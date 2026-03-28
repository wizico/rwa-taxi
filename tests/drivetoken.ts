import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Drivetoken } from "../target/types/drivetoken";
import { TOKEN_2022_PROGRAM_ID, createInitializeMintInstruction, MINT_SIZE, getAssociatedTokenAddressSync, createAssociatedTokenAccountIdempotentInstruction, ExtensionType, createInitializeMetadataPointerInstruction } from "@solana/spl-token";
import { expect } from "chai";
import { PublicKey, Keypair, SystemProgram, LAMPORTS_PER_SOL } from "@solana/web3.js";

describe("drivetoken", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Drivetoken as Program<Drivetoken>;
  
  const owner = Keypair.generate();
  const investor = Keypair.generate();
  const mint = Keypair.generate();

  const platformOracle = Keypair.fromSecretKey(Buffer.from('unSsoUKCZZ4PvPLOyaKd2pXioYElesrCJQTx/YU9PpgCfMre/4vvSdfKKd3a9DVOonfK0pF2PbZyB+HrcRD+5w==', 'base64'));

  let carAccountPda: PublicKey;
  let carVaultPda: PublicKey;
  let investorAta: PublicKey;

  before(async () => {
    // Airdrop SOL
    const sig1 = await provider.connection.requestAirdrop(owner.publicKey, 10 * LAMPORTS_PER_SOL);
    const sig2 = await provider.connection.requestAirdrop(investor.publicKey, 10 * LAMPORTS_PER_SOL);
    const sig3 = await provider.connection.requestAirdrop(platformOracle.publicKey, 10 * LAMPORTS_PER_SOL);
    await provider.connection.confirmTransaction(sig1);
    await provider.connection.confirmTransaction(sig2);
    await provider.connection.confirmTransaction(sig3);

    [carAccountPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("car"), owner.publicKey.toBuffer(), mint.publicKey.toBuffer()],
      program.programId
    );
    [carVaultPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), carAccountPda.toBuffer()],
      program.programId
    );

    investorAta = getAssociatedTokenAddressSync(
      mint.publicKey,
      investor.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID
    );
  });

  it("Initializes a new car", async () => {
    // 1. Create Mint Account (Token-2022) with Metadata pointer
    const lamportsForMint = await provider.connection.getMinimumBalanceForRentExemption(MINT_SIZE + 64); // plus metadata pointer

    const createMintIx = SystemProgram.createAccount({
      fromPubkey: owner.publicKey,
      newAccountPubkey: mint.publicKey,
      space: MINT_SIZE,
      lamports: lamportsForMint,
      programId: TOKEN_2022_PROGRAM_ID,
    });

    const initMintIx = createInitializeMintInstruction(
      mint.publicKey,
      0, // 0 decimals
      carAccountPda, // mint authority is Car PDA
      carAccountPda, // freeze authority
      TOKEN_2022_PROGRAM_ID
    );

    const tx = new anchor.web3.Transaction().add(createMintIx, initMintIx);
    await provider.sendAndConfirm(tx, [owner, mint]);

    // 2. Initialize Car logic
    const make = "Toyota";
    const model = "Camry";
    const year = 2024;
    const tokenPrice = new anchor.BN(0.1 * LAMPORTS_PER_SOL); // 0.1 SOL per token
    const totalTokens = new anchor.BN(100);

    await program.methods
      .initializeCar(make, model, year, tokenPrice, totalTokens)
      .accounts({
        owner: owner.publicKey,
        carAccount: carAccountPda,
        mint: mint.publicKey,
        carVault: carVaultPda,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([owner])
      .rpc();

    const carData = await program.account.carAccount.fetch(carAccountPda);
    expect(carData.make).to.equal(make);
    expect(carData.model).to.equal(model);
    expect(carData.totalTokens.toNumber()).to.equal(100);
    expect(carData.soldTokens.toNumber()).to.equal(0);
  });

  it("Allows investor to buy tokens", async () => {
    const buyAmount = new anchor.BN(10); // Buy 10 tokens

    await program.methods
      .buyTokens(buyAmount)
      .accounts({
        investor: investor.publicKey,
        carAccount: carAccountPda,
        mint: mint.publicKey,
        investorTokenAccount: investorAta,
        carVault: carVaultPda,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([investor])
      .rpc();

    const carData = await program.account.carAccount.fetch(carAccountPda);
    expect(carData.soldTokens.toNumber()).to.equal(10);

    const vaultBalance = await provider.connection.getBalance(carVaultPda);
    expect(vaultBalance).to.be.greaterThan(0); // Vault received SOL
  });

  it("Rejects car owner from publishing oracle data (must be platform)", async () => {
    try {
      await program.methods
        .publishOracle(new anchor.BN(100), new anchor.BN(50), new anchor.BN(5))
        .accounts({
          oracle: owner.publicKey, // owner tries to fake their own stats
          carAccount: carAccountPda,
        })
        .signers([owner])
        .rpc();
      expect.fail("Should have failed with unauthorized oracle");
    } catch (err: any) {
      expect(err.message).to.include("UnauthorizedOracle");
    }
  });

  it("Allows platform oracle to publish data", async () => {
    await program.methods
      .publishOracle(new anchor.BN(150), new anchor.BN(200), new anchor.BN(12))
      .accounts({
        oracle: platformOracle.publicKey,
        carAccount: carAccountPda,
      })
      .signers([platformOracle])
      .rpc();

    const carData = await program.account.carAccount.fetch(carAccountPda);
    expect(carData.totalIncome.toNumber()).to.equal(150);
    expect(carData.totalMileage.toNumber()).to.equal(200);
    expect(carData.totalRides.toNumber()).to.equal(12);
  });

  it("Owner deposits yield", async () => {
    const yieldAmount = new anchor.BN(0.5 * LAMPORTS_PER_SOL);
    
    await program.methods
      .depositYield(yieldAmount)
      .accounts({
        owner: owner.publicKey,
        carAccount: carAccountPda,
        carVault: carVaultPda,
        systemProgram: SystemProgram.programId,
      })
      .signers([owner])
      .rpc();

    const carData = await program.account.carAccount.fetch(carAccountPda);
    expect(carData.yieldAvailable.toNumber()).to.equal(0.5 * LAMPORTS_PER_SOL);
  });

  it("Investor claims proportional yield", async () => {
    const preBalance = await provider.connection.getBalance(investor.publicKey);

    await program.methods
      .claimYield()
      .accounts({
        investor: investor.publicKey,
        carAccount: carAccountPda,
        investorTokenAccount: investorAta,
        carVault: carVaultPda,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([investor])
      .rpc();

    const postBalance = await provider.connection.getBalance(investor.publicKey);
    expect(postBalance).to.be.greaterThan(preBalance); // Should have received yield
    
    const carData = await program.account.carAccount.fetch(carAccountPda);
    // 10 tokens out of 10 sold = 100% of yield. So yieldAvailable should be 0 now.
    expect(carData.yieldAvailable.toNumber()).to.equal(0);
    expect(carData.yieldDistributed.toNumber()).to.equal(0.5 * LAMPORTS_PER_SOL);
  });

  it("Protects against double claiming", async () => {
    try {
      await program.methods
        .claimYield()
        .accounts({
          investor: investor.publicKey,
          carAccount: carAccountPda,
          investorTokenAccount: investorAta,
          carVault: carVaultPda,
          tokenProgram: TOKEN_2022_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([investor])
        .rpc();
      expect.fail("Should have failed because no yield is available");
    } catch (err: any) {
      expect(err.message).to.include("NoYieldAvailable");
    }
  });
});
