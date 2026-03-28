import { NextResponse } from 'next/server';
import { Connection, PublicKey } from '@solana/web3.js';
import { AnchorProvider, Program, Idl } from '@coral-xyz/anchor';
import IDL from '@/idl/drivetoken.json';

const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';

/**
 * GET /api/stats
 * Returns aggregated platform stats computed from live on-chain data.
 */
export async function GET() {
  try {
    const connection = new Connection(rpcUrl, 'confirmed');

    const provider = new AnchorProvider(
      connection,
      {
        publicKey: PublicKey.default,
        signTransaction: async () => { throw new Error('readonly'); },
        signAllTransactions: async () => { throw new Error('readonly'); },
      } as any,
      { preflightCommitment: 'processed' }
    );

    const program = new Program(IDL as Idl, provider) as any;
    const accounts = await program.account.carAccount.all();

    const totalCars = accounts.length;
    const totalTokensIssued = accounts.reduce((s: number, a: any) => s + a.account.totalTokens.toNumber(), 0);
    const totalSold = accounts.reduce((s: number, a: any) => s + a.account.soldTokens.toNumber(), 0);
    const totalFleetValue = accounts.reduce((s: number, a: any) => {
      const price = a.account.tokenPriceLamports.toNumber() / 1_000_000;
      const tokens = a.account.totalTokens.toNumber();
      return s + price * tokens;
    }, 0);
    const totalIncome = accounts.reduce((s: number, a: any) => s + a.account.totalIncome.toNumber(), 0);
    const fundingCars = accounts.filter((a: any) => a.account.soldTokens.toNumber() < a.account.totalTokens.toNumber()).length;

    return NextResponse.json({
      totalCars,
      totalTokensIssued,
      totalSold,
      totalFleetValue: Math.round(totalFleetValue),
      totalIncome: Math.round(totalIncome / 1_000_000),
      activeCars: totalCars - fundingCars,
      fundingCars,
      network: 'solana_devnet',
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
