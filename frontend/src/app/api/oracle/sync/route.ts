import { NextRequest, NextResponse } from 'next/server';
import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { AnchorProvider, Program, Idl } from '@coral-xyz/anchor';
import BN from 'bn.js';
import IDL from '@/idl/drivetoken.json';

const PROGRAM_ID = new PublicKey('FdGTFdWJLGJucoXKb7HY3BFPgCfCaCsZX7jXESfcMtSn');
void PROGRAM_ID;

/**
 * POST /api/oracle/sync
 * Called by Vercel Cron every 30 minutes to publish oracle data on-chain.
 * Can also be triggered manually.
 */
export async function POST(req: NextRequest) {
  // Protect endpoint with a secret token
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const privateKeyB64 = process.env.ORACLE_PRIVATE_KEY;
  if (!privateKeyB64) {
    return NextResponse.json({
      success: true,
      mode: 'demo',
      message: 'ORACLE_PRIVATE_KEY not set — running in demo mode (no on-chain TX)',
    });
  }

  const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
  const connection = new Connection(rpcUrl, 'confirmed');

  let oracleKeypair: Keypair;
  try {
    oracleKeypair = Keypair.fromSecretKey(Buffer.from(privateKeyB64, 'base64'));
  } catch {
    return NextResponse.json({ error: 'Invalid ORACLE_PRIVATE_KEY' }, { status: 500 });
  }

  const wallet = {
    publicKey: oracleKeypair.publicKey,
    signTransaction: async (tx: any) => { tx.partialSign(oracleKeypair); return tx; },
    signAllTransactions: async (txs: any[]) => { txs.forEach(tx => tx.partialSign(oracleKeypair)); return txs; },
  };

  const provider = new AnchorProvider(connection, wallet as any, { preflightCommitment: 'processed' });
  const program = new Program(IDL as Idl, provider) as any;

  // Fetch all live car accounts from chain
  const carAccounts = await program.account.carAccount.all();

  const results = [];

  for (const acc of carAccounts) {
    const carId = acc.publicKey.toBase58();
    try {
      const data = acc.account;
      
      // Extract Token-2022 inline metadata (we have the mint in `data.mint`)
      // To keep it simple in the loop and avoid heavy RPC TokenMetadata calls on every sync if we already have a robust mapping, 
      // but for the demo we'll fetch it to get the license plate.
      let licensePlate = 'UNKNOWN';
      try {
        const { getTokenMetadata, TOKEN_2022_PROGRAM_ID } = require('@solana/spl-token');
        const meta = await getTokenMetadata(connection, data.mint, 'processed', TOKEN_2022_PROGRAM_ID);
        if (meta?.additionalMetadata) {
          const lpField = meta.additionalMetadata.find(([k]: [string, string]) => k === 'license_plate');
          if (lpField) licensePlate = lpField[1];
        }
      } catch (e) {
        console.error(`Failed to read metadata for ${carId}`);
      }
      
      // Use YandexFleetService to get realistic data based on license plate
      const { YandexFleetService } = require('@/lib/yandexFleet');
      const stats = await YandexFleetService.getIncrementalStats(licensePlate);

      const newIncome = (data.totalIncome?.toNumber() ?? 0) + stats.incomeIncrement;
      const newMileage = (data.totalMileage?.toNumber() ?? 0) + stats.mileageIncrement;
      const newRides = (data.totalRides?.toNumber() ?? 0) + stats.ridesIncrement;

      const tx = await program.methods
        .publishOracle(new BN(newIncome), new BN(newMileage), new BN(newRides))
        .accounts({
          oracle: oracleKeypair.publicKey,
          carAccount: acc.publicKey,
        })
        .transaction();

      const { blockhash } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.feePayer = oracleKeypair.publicKey;
      tx.sign(oracleKeypair);

      const sig = await connection.sendRawTransaction(tx.serialize());
      await connection.confirmTransaction(sig, 'processed');

      results.push({ carId, licensePlate, status: 'ok', signature: sig });
      console.log(`✅ publish_oracle for ${carId} [${licensePlate}]: ${sig}`);
    } catch (err: any) {
      results.push({ carId, status: 'error', message: err.message });
      console.error(`❌ publish_oracle for ${carId}:`, err.message);
    }
  }

  return NextResponse.json({
    success: true,
    mode: 'on-chain',
    processed: carAccounts.length,
    results,
    timestamp: new Date().toISOString(),
  });
}
