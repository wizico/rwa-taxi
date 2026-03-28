import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Connection, Keypair, PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js';
import { CarOracleData } from '../common/types';

@Injectable()
export class OracleService {
  private readonly logger = new Logger(OracleService.name);
  private connection: Connection;
  private oracleKeypair: Keypair | null = null;

  // In-memory store for demo (production would use PDA on-chain)
  private readonly oracleData = new Map<string, CarOracleData>();

  constructor(private configService: ConfigService) {
    const rpcUrl = this.configService.get<string>(
      'SOLANA_RPC_URL',
      'https://api.devnet.solana.com',
    );
    this.connection = new Connection(rpcUrl, 'confirmed');

    // Initialize oracle keypair if private key is provided
    const privateKey = this.configService.get<string>('ORACLE_PRIVATE_KEY');
    if (privateKey) {
      try {
        const decoded = Buffer.from(privateKey, 'base64');
        this.oracleKeypair = Keypair.fromSecretKey(decoded);
        this.logger.log(
          `Oracle wallet: ${this.oracleKeypair.publicKey.toBase58()}`,
        );
      } catch {
        this.logger.warn('Invalid ORACLE_PRIVATE_KEY — running in demo mode');
      }
    } else {
      this.logger.log('No ORACLE_PRIVATE_KEY — running in demo mode (in-memory)');
    }
  }

  /**
   * Publish car performance data to the oracle.
   * In production: writes to Solana PDA.
   * In demo: stores in-memory.
   */
  async publishCarData(data: CarOracleData): Promise<{
    success: boolean;
    txSignature?: string;
  }> {
    this.logger.log(
      `Publishing oracle data for car ${data.carId}: income=$${data.totalIncome}, mileage=${data.totalMileage}`,
    );

    // Store in-memory for REST API access
    this.oracleData.set(data.carId, {
      ...data,
      lastUpdated: new Date().toISOString(),
    });

    // If oracle keypair is available, also write a memo to Solana
    if (this.oracleKeypair) {
      try {
        const memoData = JSON.stringify({
          type: 'rwa_oracle',
          carId: data.carId,
          income: data.totalIncome,
          mileage: data.totalMileage,
          rides: data.totalRides,
          ts: Date.now(),
        });

        const MEMO_PROGRAM_ID = new PublicKey(
          'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr',
        );

        const instruction = new TransactionInstruction({
          keys: [
            {
              pubkey: this.oracleKeypair.publicKey,
              isSigner: true,
              isWritable: true,
            },
          ],
          programId: MEMO_PROGRAM_ID,
          data: Buffer.from(memoData),
        });

        const transaction = new Transaction().add(instruction);

        const { blockhash } = await this.connection.getLatestBlockhash();
        transaction.recentBlockhash = blockhash;
        transaction.feePayer = this.oracleKeypair.publicKey;

        transaction.sign(this.oracleKeypair);
        const txSignature = await this.connection.sendRawTransaction(
          transaction.serialize(),
        );

        this.logger.log(`Oracle TX submitted: ${txSignature}`);
        return { success: true, txSignature };
      } catch (error) {
        const err = error as { message?: string };
        this.logger.error(`Failed to publish on-chain: ${err.message}`);
        return { success: true }; // In-memory still succeeded
      }
    }

    return { success: true };
  }

  /**
   * Get latest oracle data for a car.
   */
  getCarData(carId: string): CarOracleData | undefined {
    return this.oracleData.get(carId);
  }

  /**
   * Get all oracle data.
   */
  getAllData(): CarOracleData[] {
    return Array.from(this.oracleData.values());
  }
}
