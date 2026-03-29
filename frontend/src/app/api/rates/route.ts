import { NextResponse } from 'next/server';

export const revalidate = 60; // Next.js ISR (cache response for 60 seconds)

export async function GET() {
  try {
    const res = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=SOLUSDT', {
      next: { revalidate: 60 }
    });
    const data = await res.json();
    const solUsd = parseFloat(data.price);
    // Rough peg: 1 USD = 500 KZT
    const solKzt = solUsd * 500;
    return NextResponse.json({ solKzt, solUsd });
  } catch(e) {
    console.error('Failed to fetch SOL rate:', e);
    return NextResponse.json({ solKzt: 100000, solUsd: 200 }); // strict fallback
  }
}
