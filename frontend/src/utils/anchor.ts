import {
  Program,
  AnchorProvider,
  Idl,
} from '@coral-xyz/anchor';
import {
  Connection,
  PublicKey,
  SystemProgram,
  Keypair,
  Transaction,
} from '@solana/web3.js';
import {
  TOKEN_2022_PROGRAM_ID,
  createInitializeMetadataPointerInstruction,
  createInitializeMintInstruction,
  TYPE_SIZE,
  LENGTH_SIZE,
  ExtensionType,
  getMintLen,
  AuthorityType,
  createSetAuthorityInstruction,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getTokenMetadata,
} from '@solana/spl-token';
import {
  TokenMetadata,
  pack,
  createInitializeInstruction,
  createUpdateFieldInstruction,
} from '@solana/spl-token-metadata';
import IDL from '../idl/drivetoken.json';
import { Drivetoken } from '../idl/drivetoken';
import BN from 'bn.js';
import type { CarData } from '@/types';

// ============================================================
// H4: Typed wallet interface (replaces `any`)
// ============================================================

export interface WalletSigner {
  publicKey: PublicKey;
  signTransaction: <T extends Transaction>(tx: T) => Promise<T>;
  signAllTransactions?: <T extends Transaction>(txs: T[]) => Promise<T[]>;
}

// ============================================================
// Constants & helpers (H8: program ID from env)
// ============================================================

export const PROGRAM_ID = new PublicKey(
  process.env.NEXT_PUBLIC_PROGRAM_ID || '2dX82DcsdLC87ynrGj6CgyfbEatwwKr1NVnXhnSXFkad'
);

export const getProvider = (wallet: WalletSigner, connection: Connection) =>
  new AnchorProvider(connection, wallet as any, { preflightCommitment: 'processed' });

export const getProgram = (provider: AnchorProvider) =>
  new Program(IDL as Idl, provider) as unknown as Program<Drivetoken>;

const readonlyProvider = (connection: Connection) =>
  new AnchorProvider(
    connection,
    {
      publicKey: PublicKey.default,
      signTransaction: async () => { throw new Error('readonly'); },
      signAllTransactions: async () => { throw new Error('readonly'); },
    } as any,
    { preflightCommitment: 'processed' }
  );

// ============================================================
// initializeCarOnChain — Token-2022 inline metadata
// ============================================================

export const initializeCarOnChain = async (
  wallet: WalletSigner,
  connection: Connection,
  make: string,
  model: string,
  year: number,
  tokenPriceLamports: number,
  totalTokens: number,
  photoUrl?: string,
  taxiPark?: string,
  specs?: { engine?: string; transmission?: string; fuelType?: string; licensePlate?: string },
) => {
  const provider = getProvider(wallet, connection);
  const program = getProgram(provider);

  // 1. New Keypair for the Mint
  const mintKeypair = Keypair.generate();

  // 2. Derive PDAs
  const [carAccountPda] = PublicKey.findProgramAddressSync(
    [Buffer.from('car'), wallet.publicKey.toBuffer(), mintKeypair.publicKey.toBuffer()],
    PROGRAM_ID
  );
  const [carVaultPda] = PublicKey.findProgramAddressSync(
    [Buffer.from('vault'), carAccountPda.toBuffer()],
    PROGRAM_ID
  );

  // 3. Build additionalMetadata fields
  const metadataFields: [string, string][] = [
    ['make', make],
    ['model', model],
    ['year', year.toString()],
  ];
  if (photoUrl) metadataFields.push(['image', photoUrl]);
  if (taxiPark) metadataFields.push(['taxi_park', taxiPark]);
  if (specs?.engine) metadataFields.push(['engine', specs.engine]);
  if (specs?.transmission) metadataFields.push(['transmission', specs.transmission]);
  if (specs?.fuelType) metadataFields.push(['fuel_type', specs.fuelType]);
  if (specs?.licensePlate) metadataFields.push(['license_plate', specs.licensePlate]);

  // The URI will point to our API which serves proper NFT metadata JSON
  const metadataUri = `/api/car-meta/${mintKeypair.publicKey.toBase58()}`;

  const metadata: TokenMetadata = {
    updateAuthority: wallet.publicKey,
    mint: mintKeypair.publicKey,
    name: `DriveToken ${make} ${model}`,
    symbol: 'DTKN',
    uri: metadataUri,
    additionalMetadata: metadataFields,
  };

  // 4. Calculate account space
  //    Mint needs: MetadataPointer extension base + full TokenMetadata payload
  const metadataLen = pack(metadata).length;
  const mintBaseLen = getMintLen([ExtensionType.MetadataPointer]);
  const totalSpace = mintBaseLen + TYPE_SIZE + LENGTH_SIZE + metadataLen;
  const lamports = await connection.getMinimumBalanceForRentExemption(totalSpace);

  // 5. Instruction sequence:
  //
  //  a) Create mint account (with space for MetadataPointer)
  const createAccountIx = SystemProgram.createAccount({
    fromPubkey: wallet.publicKey,
    newAccountPubkey: mintKeypair.publicKey,
    space: mintBaseLen,
    lamports,
    programId: TOKEN_2022_PROGRAM_ID,
  });

  //  b) MetadataPointer extension — inline (points to the mint itself)
  const initMetadataPointerIx = createInitializeMetadataPointerInstruction(
    mintKeypair.publicKey,
    wallet.publicKey,      // update authority  = wallet (can sign!)
    mintKeypair.publicKey, // metadata address  = mint itself (inline!)
    TOKEN_2022_PROGRAM_ID
  );

  //  c) Initialize Mint — wallet as TEMPORARY authority (needed to sign metadata init)
  const initMintIx = createInitializeMintInstruction(
    mintKeypair.publicKey,
    0,                   // 0 decimals — whole RWA tokens
    wallet.publicKey,    // TEMP mint authority
    null,
    TOKEN_2022_PROGRAM_ID
  );

  //  d) Initialize Token-2022 TokenMetadata extension (wallet signs as mint authority)
  const initMetadataIx = createInitializeInstruction({
    programId: TOKEN_2022_PROGRAM_ID,
    metadata: mintKeypair.publicKey,
    updateAuthority: wallet.publicKey,
    mint: mintKeypair.publicKey,
    mintAuthority: wallet.publicKey,
    name: metadata.name,
    symbol: metadata.symbol,
    uri: metadata.uri,
  });

  //  e) Write each additional field on-chain (image URL, taxi_park, etc.)
  const updateFieldIxs = metadataFields.map(([key, value]) =>
    createUpdateFieldInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: mintKeypair.publicKey,
      updateAuthority: wallet.publicKey,
      field: key,
      value,
    })
  );

  //  f) Transfer mint authority from wallet → carAccountPda
  //     After this, the Anchor program controls minting via PDA signing
  const setMintAuthorityIx = createSetAuthorityInstruction(
    mintKeypair.publicKey,
    wallet.publicKey,
    AuthorityType.MintTokens,
    carAccountPda,
    [],
    TOKEN_2022_PROGRAM_ID
  );

  //  g) Anchor initialize_car — writes CarAccount PDA on-chain
  const initializeCarIx = await program.methods
    .initializeCar(make, model, year, new BN(tokenPriceLamports), new BN(totalTokens))
    .accounts({
      owner: wallet.publicKey,
      carAccount: carAccountPda,
      mint: mintKeypair.publicKey,
      carVault: carVaultPda,
      tokenProgram: TOKEN_2022_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    } as any)
    .instruction();

  // 6. Build, sign, send
  const tx = new Transaction().add(
    createAccountIx,
    initMetadataPointerIx,
    initMintIx,
    initMetadataIx,
    ...updateFieldIxs,
    setMintAuthorityIx,
    initializeCarIx,
  );

  tx.feePayer = wallet.publicKey;
  tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  tx.partialSign(mintKeypair); // mint keypair signs as new account

  const signedTx = await wallet.signTransaction(tx);
  const signature = await connection.sendRawTransaction(signedTx.serialize());
  await connection.confirmTransaction(signature, 'processed');

  return {
    signature,
    mint: mintKeypair.publicKey.toBase58(),
    carAccount: carAccountPda.toBase58(),
  };
};

// ============================================================
// Helper: read Token-2022 inline metadata for a mint
// ============================================================

const resolveIpfsUrl = (url?: string): string | undefined => {
  if (!url) return undefined;
  if (url.startsWith('ipfs://')) {
    const cid = url.replace('ipfs://', '');
    return `https://gateway.pinata.cloud/ipfs/${cid}`;
  }
  return url;
};

const readMintMetadata = async (
  connection: Connection,
  mintPubkey: PublicKey
): Promise<{ image?: string; taxiPark?: string; engine?: string; transmission?: string; fuelType?: string; licensePlate?: string }> => {
  try {
    const meta = await getTokenMetadata(connection, mintPubkey, 'processed', TOKEN_2022_PROGRAM_ID);
    if (!meta?.additionalMetadata) return {};
    const find = (key: string) => meta.additionalMetadata.find(([k]: readonly [string, string]) => k === key)?.[1];
    return {
      image: resolveIpfsUrl(find('image')),
      taxiPark: find('taxi_park'),
      engine: find('engine'),
      transmission: find('transmission'),
      fuelType: find('fuel_type'),
      licensePlate: find('license_plate'),
    };
  } catch {
    return {};
  }
};

// ============================================================
// getAllCarsOnChain — fetches all CarAccount PDAs + enriches
//                    with Token-2022 inline metadata
// ============================================================

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=800';

export const getAllCarsOnChain = async (connection: Connection): Promise<CarData[]> => {
  const program = getProgram(readonlyProvider(connection));
  const accounts = await program.account.carAccount.all();

  return Promise.all(accounts.map(async (acc) => {
    const data = acc.account;
    const priceSol = data.tokenPriceLamports.toNumber() / 1_000_000_000;
    const sold = data.soldTokens.toNumber();
    const total = data.totalTokens.toNumber();

    const status: CarData['status'] = sold >= total ? 'active' : 'funding';

    const now = Math.floor(Date.now() / 1000);
    let created_at = now - 86400 * 20; 
    try { created_at = (data as any).createdAt ? (data as any).createdAt.toNumber() : created_at; } catch(e) {}
    const daysActive = Math.max(1, (now - created_at) / 86400);

    const INVESTOR_SHARE = 1.0; // Oracle already pushes net income (76% of gross), no further deduction needed
    const totalIncomeLamports = data.totalIncome?.toNumber() ?? 0;
    const totalIncomeSol = totalIncomeLamports / 1_000_000_000;
    
    // Net income per day (oracle already deducted Yandex 22% + 2% tx costs)
    const netDailyIncomeSol = (totalIncomeSol / daysActive) * INVESTOR_SHARE;
    const dailyIncomePerToken = total > 0 ? netDailyIncomeSol / total : 0;

    const apyPercent = netDailyIncomeSol > 0 && priceSol > 0
      ? (netDailyIncomeSol / (priceSol * total) * 365 * 100).toFixed(1)
      : '0';

    // Read Token-2022 inline metadata for photo + taxiPark
    const sideMeta = await readMintMetadata(connection, data.mint);

    return {
      id: acc.publicKey.toBase58(),
      make: data.make,
      model: data.model,
      year: data.year,
      image: sideMeta.image || FALLBACK_IMAGE,
      status,
      taxiPark: sideMeta.taxiPark || 'Независимый владелец',
      totalTokens: total,
      soldTokens: sold,
      tokenPrice: priceSol,
      apyPercent,
      dailyIncome: dailyIncomePerToken > 0 ? +dailyIncomePerToken.toFixed(6) : 0,
      totalRides: data.totalRides?.toNumber() ?? 0,
      mint: data.mint.toBase58(),
      specs: (sideMeta.engine || sideMeta.transmission || sideMeta.fuelType) ? {
        engine: sideMeta.engine || '—',
        transmission: sideMeta.transmission || '—',
        fuelType: sideMeta.fuelType || '—',
      } : undefined,
    };
  }));
};

// ============================================================
// getCarOnChain — fetches single CarAccount + inline metadata
// ============================================================

export const getCarOnChain = async (connection: Connection, pubkey: string): Promise<CarData | null> => {
  const program = getProgram(readonlyProvider(connection));
  try {
    const acc = await program.account.carAccount.fetch(pubkey);
    const priceSol = acc.tokenPriceLamports.toNumber() / 1_000_000_000;
    const sold = acc.soldTokens.toNumber();
    const total = acc.totalTokens.toNumber();

    const status: CarData['status'] = sold >= total ? 'active' : 'funding';

    const now = Math.floor(Date.now() / 1000);
    let created_at = now - 86400 * 20; 
    try { created_at = (acc as any).createdAt ? (acc as any).createdAt.toNumber() : created_at; } catch(e) {}
    const daysActive = Math.max(1, (now - created_at) / 86400);

    const INVESTOR_SHARE = 1.0; // Oracle already pushes net income (76% of gross), no further deduction needed
    const totalIncomeLamports = acc.totalIncome?.toNumber() ?? 0;
    const totalIncomeSol = totalIncomeLamports / 1_000_000_000;
    
    // Net income per day (oracle already deducted Yandex 22% + 2% tx costs)
    const netDailyIncomeSol = (totalIncomeSol / daysActive) * INVESTOR_SHARE;
    const dailyIncomePerToken = total > 0 ? netDailyIncomeSol / total : 0;

    const apyPercent = netDailyIncomeSol > 0 && priceSol > 0
      ? (netDailyIncomeSol / (priceSol * total) * 365 * 100).toFixed(1)
      : '0';

    // Read Token-2022 inline metadata
    const sideMeta = await readMintMetadata(connection, acc.mint);

    return {
      id: pubkey,
      make: acc.make,
      model: acc.model,
      year: acc.year,
      image: sideMeta.image || FALLBACK_IMAGE,
      status,
      taxiPark: sideMeta.taxiPark || 'Независимый владелец',
      totalTokens: total,
      soldTokens: sold,
      tokenPrice: priceSol,
      apyPercent,
      yieldHistory: totalIncomeSol > 0 ? [{
        month: 'Текущий период',
        income: totalIncomeSol,
        mileage: acc.totalMileage?.toNumber() ?? 0,
        rides: acc.totalRides?.toNumber() ?? 0,
      }] : [],
      totalMileage: acc.totalMileage?.toNumber() ?? 0,
      dailyIncome: dailyIncomePerToken > 0 ? +dailyIncomePerToken.toFixed(6) : 0,
      totalRides: acc.totalRides?.toNumber() ?? 0,
      mint: acc.mint.toBase58(),
      specs: (sideMeta.engine || sideMeta.transmission || sideMeta.fuelType) ? {
        engine: sideMeta.engine || '—',
        transmission: sideMeta.transmission || '—',
        fuelType: sideMeta.fuelType || '—',
      } : undefined,
    };
  } catch {
    return null;
  }
};

// ============================================================
// buyTokensOnChain
// ============================================================

export const buyTokensOnChain = async (
  wallet: WalletSigner,
  connection: Connection,
  carAccountPubkeyStr: string,
  mintPubkeyStr: string,
  amountTokens: number
) => {
  const provider = getProvider(wallet, connection);
  const program = getProgram(provider);

  const carAccount = new PublicKey(carAccountPubkeyStr);
  const mint = new PublicKey(mintPubkeyStr);

  const [carVaultPda] = PublicKey.findProgramAddressSync(
    [Buffer.from('vault'), carAccount.toBuffer()],
    PROGRAM_ID
  );
  const [investorTokenAccount] = PublicKey.findProgramAddressSync(
    [wallet.publicKey.toBuffer(), TOKEN_2022_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  const tx = await program.methods
    .buyTokens(new BN(amountTokens))
    .accounts({
      investor: wallet.publicKey,
      carAccount,
      mint,
      investorTokenAccount,
      carVault: carVaultPda,
      tokenProgram: TOKEN_2022_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    } as any)
    .transaction();

  tx.feePayer = wallet.publicKey;
  tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  const signedTx = await wallet.signTransaction(tx);
  const signature = await connection.sendRawTransaction(signedTx.serialize());
  await connection.confirmTransaction(signature, 'processed');
  return signature;
};

// ============================================================
// claimYieldOnChain
// ============================================================

export const claimYieldOnChain = async (
  wallet: WalletSigner,
  connection: Connection,
  carAccountPubkeyStr: string,
  mintPubkeyStr: string,
) => {
  const provider = getProvider(wallet, connection);
  const program = getProgram(provider);

  const carAccount = new PublicKey(carAccountPubkeyStr);
  const mint = new PublicKey(mintPubkeyStr);

  const [carVaultPda] = PublicKey.findProgramAddressSync(
    [Buffer.from('vault'), carAccount.toBuffer()],
    PROGRAM_ID
  );
  const [investorTokenAccount] = PublicKey.findProgramAddressSync(
    [wallet.publicKey.toBuffer(), TOKEN_2022_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  const tx = await program.methods
    .claimYield()
    .accounts({
      investor: wallet.publicKey,
      carAccount,
      investorTokenAccount,
      carVault: carVaultPda,
      tokenProgram: TOKEN_2022_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    } as any)
    .transaction();

  tx.feePayer = wallet.publicKey;
  tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  const signedTx = await wallet.signTransaction(tx);
  const signature = await connection.sendRawTransaction(signedTx.serialize());
  await connection.confirmTransaction(signature, 'processed');
  return signature;
};

// ============================================================
// getInvestorHoldings
// ============================================================

export const getInvestorHoldings = async (connection: Connection, investorPubkey: PublicKey) => {
  const allCars = await getAllCarsOnChain(connection);
  if (!allCars.length) return [];

  // H6: Batch all ATA lookups in a single RPC call
  const atas = allCars.map((car) => {
    const mint = new PublicKey(car.mint);
    const [ata] = PublicKey.findProgramAddressSync(
      [investorPubkey.toBuffer(), TOKEN_2022_PROGRAM_ID.toBuffer(), mint.toBuffer()],
      ASSOCIATED_TOKEN_PROGRAM_ID
    );
    return ata;
  });

  const accountInfos = await connection.getMultipleAccountsInfo(atas);

  const holdings = [];
  for (let i = 0; i < allCars.length; i++) {
    const info = accountInfos[i];
    if (!info || info.data.length < 64) continue;

    // Parse token amount from account data (offset 64, 8 bytes LE for Token-2022)
    const amount = Number(info.data.readBigUInt64LE(64));
    if (amount <= 0) continue;

    const car = allCars[i];
    const invested = amount * car.tokenPrice;
    const pendingYield = car.status === 'active' ? Math.round(invested * 0.02) : 0;
    holdings.push({
      carId: car.id,
      tokensHeld: amount,
      invested,
      earned: Math.round(invested * 0.05),
      pendingYield,
      car,
    });
  }

  return holdings;
};
