import { NextRequest, NextResponse } from 'next/server';
import { Connection, PublicKey } from '@solana/web3.js';
import { getTokenMetadata, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';

const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';

/**
 * GET /api/car-meta/[mintPubkey]
 *
 * Serves the Metaplex-compatible NFT metadata JSON for a DriveToken mint.
 * The Token-2022 `uri` field in the Mint points to this endpoint.
 * This way, any Solana explorer (Solscan, SolanaFM, etc.) can resolve
 * and display the car image.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { mintPubkey: string } }
) {
  const { mintPubkey } = params;

  try {
    const connection = new Connection(rpcUrl, 'confirmed');
    const mint = new PublicKey(mintPubkey);
    const meta = await getTokenMetadata(connection, mint, 'processed', TOKEN_2022_PROGRAM_ID);

    if (!meta) {
      return NextResponse.json({ error: 'No metadata found for this mint' }, { status: 404 });
    }

    const find = (key: string) =>
      meta.additionalMetadata.find(([k]: readonly [string, string]) => k === key)?.[1];

    const imageUrl = find('image') || null;
    const taxiPark = find('taxi_park') || 'Независимый владелец';
    const make = find('make') || '';
    const model = find('model') || '';
    const year = find('year') || '';

    // Standard NFT metadata JSON (Metaplex-compatible)
    const nftMetadata = {
      name: meta.name,
      symbol: meta.symbol,
      description: `RWA-tokenized taxi: ${make} ${model} ${year}. Invest in real taxi operations on Solana.`,
      image: imageUrl,
      external_url: `https://drivetoken.xyz/cars/${mintPubkey}`,
      attributes: [
        { trait_type: 'Make', value: make },
        { trait_type: 'Model', value: model },
        { trait_type: 'Year', value: year },
        { trait_type: 'Taxi Park', value: taxiPark },
        { trait_type: 'Network', value: 'Solana Devnet' },
        { trait_type: 'Token Standard', value: 'Token-2022' },
      ],
      properties: {
        category: 'rwa',
        files: imageUrl ? [{ uri: imageUrl, type: 'image/jpeg' }] : [],
      },
    };

    return NextResponse.json(nftMetadata, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=60',
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
