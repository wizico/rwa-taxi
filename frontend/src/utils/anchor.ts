import { Program, AnchorProvider, Idl } from '@coral-xyz/anchor';
import { Connection, PublicKey, SystemProgram, Keypair, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import {
  createInitializeMintInstruction,
  getMinimumBalanceForRentExemptMint,
  MINT_SIZE,
  TOKEN_2022_PROGRAM_ID,
  createInitializeMetadataPointerInstruction,
  TYPE_SIZE,
  LENGTH_SIZE,
  ExtensionType,
  getMintLen
} from '@solana/spl-token';
import { TokenMetadata, pack } from '@solana/spl-token-metadata';
import IDL from '../idl/drivetoken.json';
import { Drivetoken } from '../idl/drivetoken';
import BN from 'bn.js';

export const PROGRAM_ID = new PublicKey("FdGTFdWJLGJucoXKb7HY3BFPgCfCaCsZX7jXESfcMtSn");

export const getProvider = (wallet: any, connection: Connection) => {
  return new AnchorProvider(connection, wallet, {
    preflightCommitment: 'processed',
  });
};

export const getProgram = (provider: AnchorProvider) => {
  return new Program(IDL as Idl, provider) as unknown as Program<Drivetoken>;
};

export const initializeCarOnChain = async (
  wallet: any,
  connection: Connection,
  make: string,
  model: string,
  year: number,
  tokenPriceLamports: number,
  totalTokens: number,
  photoUrl?: string
) => {
  const provider = getProvider(wallet, connection);
  const program = getProgram(provider);

  // 1. Generate new Keypair for the Mint
  const mintKeypair = Keypair.generate();
  
  // 2. Derive PDAs
  const [carAccountPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("car"), wallet.publicKey.toBuffer(), mintKeypair.publicKey.toBuffer()],
    PROGRAM_ID
  );

  const [carVaultPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), carAccountPda.toBuffer()],
    PROGRAM_ID
  );

  // 3. Build metadata JSON URI — hosted on-chain as the token's public descriptor
  // We store car details in additionalMetadata, including the photo URL
  const metadataUri = photoUrl
    ? `data:application/json,${encodeURIComponent(JSON.stringify({
        name: `DriveToken ${make} ${model}`,
        symbol: 'DTKN',
        description: `RWA tokenized taxi: ${make} ${model} (${year})`,
        image: photoUrl,
        attributes: [
          { trait_type: 'make', value: make },
          { trait_type: 'model', value: model },
          { trait_type: 'year', value: year.toString() },
        ],
      }))}`
    : `https://drivetoken.xyz/api/meta?car=${make}-${model}-${year}`;

  const metadata: TokenMetadata = {
    updateAuthority: carAccountPda,
    mint: mintKeypair.publicKey,
    name: `DriveToken ${make} ${model}`,
    symbol: "DTKN",
    uri: metadataUri,
    additionalMetadata: [
      ["make", make],
      ["model", model],
      ["year", year.toString()],
      ["image", photoUrl || ''],
    ],
  };

  const extensionLen = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length;
  const mintLen = getMintLen([ExtensionType.MetadataPointer]);
  const lamports = await connection.getMinimumBalanceForRentExemption(mintLen + extensionLen);

  const createAccountIx = SystemProgram.createAccount({
    fromPubkey: wallet.publicKey,
    newAccountPubkey: mintKeypair.publicKey,
    space: mintLen,
    lamports,
    programId: TOKEN_2022_PROGRAM_ID,
  });

  const initializeMetadataPointerIx = createInitializeMetadataPointerInstruction(
    mintKeypair.publicKey,
    carAccountPda, // update authority
    carAccountPda, // metadata address
    TOKEN_2022_PROGRAM_ID
  );

  const initializeMintIx = createInitializeMintInstruction(
    mintKeypair.publicKey,
    0, // 0 decimals
    carAccountPda, // mint authority
    null, // freeze authority
    TOKEN_2022_PROGRAM_ID
  );

  // 4. Create anchor transaction
  const initializeCarIx = await program.methods
    .initializeCar(
      make,
      model,
      year,
      new BN(tokenPriceLamports),
      new BN(totalTokens)
    )
    .accounts({
      owner: wallet.publicKey,
      carAccount: carAccountPda,
      mint: mintKeypair.publicKey,
      carVault: carVaultPda,
      tokenProgram: TOKEN_2022_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    } as any)
    .instruction();

  // 5. Send transaction
  const tx = new Transaction().add(
    createAccountIx,
    initializeMetadataPointerIx,
    initializeMintIx,
    initializeCarIx
  );

  tx.feePayer = wallet.publicKey;
  tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;

  // Sign with the mint keypair (it's created on the fly)
  tx.partialSign(mintKeypair);

  // Send to wallet for main signature
  const signedTx = await wallet.signTransaction(tx);
  
  // Submit
  const signature = await connection.sendRawTransaction(signedTx.serialize());
  await connection.confirmTransaction(signature, 'processed');

  return {
    signature,
    mint: mintKeypair.publicKey.toBase58(),
    carAccount: carAccountPda.toBase58()
  };
};

export const getAllCarsOnChain = async (connection: Connection) => {
  // Use a dummy wallet for read-only query
  const provider = new AnchorProvider(
    connection,
    {
      publicKey: PublicKey.default,
      signTransaction: async () => { throw new Error("Readonly"); },
      signAllTransactions: async () => { throw new Error("Readonly"); },
    } as any,
    { preflightCommitment: 'processed' }
  );

  const program = getProgram(provider);
  const accounts = await program.account.carAccount.all();

  return accounts.map((acc) => {
    const data = acc.account;
    const priceUsd = data.tokenPriceLamports.toNumber() / 1_000_000;
    
    const sold = data.soldTokens.toNumber();
    const total = data.totalTokens.toNumber();
    
    // Determine status
    let status = 'funding';
    if (sold >= total) {
      status = 'active';
    }

    // Default expected yield if no income yet
    let tokenYield = 25.5; 
    if (data.totalIncome && data.totalIncome.toNumber() > 0) {
      // Very basic yield visualization for MVP
      tokenYield = (data.totalIncome.toNumber() / 1_000_000) / priceUsd * 100;
    }

    // Read photo URL from on-chain additionalMetadata if available
    // additionalMetadata is an array of [key, value] tuples stored in the Token-2022 Mint
    // We can't fetch Mint account directly here (would need extra RPC call),
    // so we store the image URL as an extra field in CarAccount via additionalMetadata in the URI.
    // For the MVP, we derive image from the carAccount's mint via a background fetch or fallback.
    const fallbackImage = "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=800";

    // Return format expected by CarCard
    return {
      id: acc.publicKey.toBase58(),
      make: data.make,
      model: data.model,
      year: data.year,
      image: fallbackImage,
      status,
      taxiPark: "Независимый владелец",
      totalTokens: total,
      soldTokens: sold,
      tokenPrice: priceUsd,
      tokenYield: tokenYield.toFixed(1),
      apyPercent: tokenYield.toFixed(1),
      dailyIncome: data.totalIncome && data.totalIncome.toNumber() > 0 
        ? ((data.totalIncome.toNumber() / 1_000_000) / 30).toFixed(1)
        : 15.5,
      totalRides: data.totalRides ? data.totalRides.toNumber() : 0,
      mint: data.mint.toBase58(),
    };
  });
};

export const getCarOnChain = async (connection: Connection, pubkey: string) => {
  const provider = new AnchorProvider(
    connection,
    {
      publicKey: PublicKey.default,
      signTransaction: async () => { throw new Error("Readonly"); },
      signAllTransactions: async () => { throw new Error("Readonly"); },
    } as any,
    { preflightCommitment: 'processed' }
  );
  
  const program = getProgram(provider);
  try {
    const acc = await program.account.carAccount.fetch(pubkey);
    
    const priceUsd = acc.tokenPriceLamports.toNumber() / 1_000_000;
    const sold = acc.soldTokens.toNumber();
    const total = acc.totalTokens.toNumber();
    
    let status = 'funding';
    if (sold >= total) status = 'active';
    
    let tokenYield = 25.5; 
    if (acc.totalIncome && acc.totalIncome.toNumber() > 0) {
      tokenYield = (acc.totalIncome.toNumber() / 1_000_000) / priceUsd * 100;
    }
    
    return {
      id: pubkey,
      make: acc.make,
      model: acc.model,
      year: acc.year,
      image: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=1200",
      status,
      taxiPark: "Независимый владелец",
      totalTokens: total,
      soldTokens: sold,
      tokenPrice: priceUsd,
      tokenYield: tokenYield.toFixed(1),
      apyPercent: tokenYield.toFixed(1),
      totalMileage: acc.totalMileage ? acc.totalMileage.toNumber() : 0,
      dailyIncome: acc.totalIncome && acc.totalIncome.toNumber() > 0 
        ? ((acc.totalIncome.toNumber() / 1_000_000) / 30).toFixed(1)
        : 15.5,
      totalRides: acc.totalRides ? acc.totalRides.toNumber() : 0,
      mint: acc.mint.toBase58(),
      specs: {
        engine: '1.6L 4-цил.',
        transmission: 'Автомат',
        fuelType: 'Бензин',
      },
      yieldHistory: [
        { month: 'Январь 2026', income: 450, mileage: 3100, rides: 215 },
        { month: 'Февраль 2026', income: 420, mileage: 2800, rides: 190 },
      ]
    };
  } catch (err) {
    console.error("Failed to fetch car", err);
    return null; // Not found
  }
};

import { ASSOCIATED_TOKEN_PROGRAM_ID } from '@solana/spl-token';

export const buyTokensOnChain = async (
  wallet: any,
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
    [Buffer.from("vault"), carAccount.toBuffer()],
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

export const claimYieldOnChain = async (
  wallet: any,
  connection: Connection,
  carAccountPubkeyStr: string,
  mintPubkeyStr: string,
) => {
  const provider = getProvider(wallet, connection);
  const program = getProgram(provider);

  const carAccount = new PublicKey(carAccountPubkeyStr);
  const mint = new PublicKey(mintPubkeyStr);

  const [carVaultPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), carAccount.toBuffer()],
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

/**
 * Fetches all cars from chain, then for each car, checks if the investor wallet
 * holds any tokens by querying the associated token account balance.
 */
export const getInvestorHoldings = async (connection: Connection, investorPubkey: PublicKey) => {
  const allCars = await getAllCarsOnChain(connection);
  if (!allCars.length) return [];

  const holdings = [];

  for (const car of allCars) {
    const mint = new PublicKey(car.mint);
    const [ata] = PublicKey.findProgramAddressSync(
      [investorPubkey.toBuffer(), TOKEN_2022_PROGRAM_ID.toBuffer(), mint.toBuffer()],
      ASSOCIATED_TOKEN_PROGRAM_ID
    );

    try {
      const tokenBalance = await connection.getTokenAccountBalance(ata);
      const amount = Number(tokenBalance.value.amount);
      if (amount > 0) {
        const invested = amount * (car.tokenPrice as number);
        const pendingYield = car.status === 'active' ? Math.round(invested * 0.02) : 0;
        holdings.push({
          carId: car.id,
          tokensHeld: amount,
          invested,
          earned: Math.round(invested * 0.05), // approximate based on APY
          pendingYield,
          car,
        });
      }
    } catch {
      // ATA doesn't exist — no holdings for this car
    }
  }

  return holdings;
};
