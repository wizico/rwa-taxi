import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

@Injectable()
export class YandexFleetService {
  private readonly logger = new Logger(YandexFleetService.name);
  private readonly client: AxiosInstance;
  private readonly parkId: string;
  private consecutiveErrors = 0;
  private readonly MAX_ERRORS = 20;

  constructor(private configService: ConfigService) {
    this.parkId = this.configService.get<string>('YANDEX_PARK_ID', 'demo_park');

    this.client = axios.create({
      baseURL: 'https://fleet-api.taxi.yandex.net',
      headers: {
        'X-Client-ID': this.configService.get<string>('YANDEX_FLEET_CLIENT_ID', ''),
        'X-Api-Key': this.configService.get<string>('YANDEX_FLEET_API_KEY', ''),
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    });
  }

  /**
   * Fetch orders (rides) for a specific date range.
   * Uses POST /v1/parks/orders/list
   * Returns gross income and ride count.
   */
  async fetchOrders(from: string, to: string): Promise<{
    orders: Array<{ id: string; price: number; status: string; created_at: string }>;
    totalIncome: number;
    rideCount: number;
  }> {
    try {
      if (this.isCircuitBroken()) {
        this.logger.warn('Circuit breaker active — skipping Yandex orders fetch');
        return { orders: [], totalIncome: 0, rideCount: 0 };
      }

      const response = await this.requestWithRetry('/v1/parks/orders/list', {
        query: {
          park: {
            id: this.parkId,
            order: {
              booked_at: { from, to },
              statuses: ['complete'],
            },
          },
        },
        limit: 500,
        offset: 0,
      });

      this.resetCircuitBreaker();

      const orders = response.data?.orders || [];
      const totalIncome = orders.reduce(
        (sum: number, o: { price: string }) => sum + parseFloat(o.price || '0'),
        0,
      );

      return {
        orders: orders.map((o: { id: string; price: string; status: string; booked_at: string }) => ({
          id: o.id,
          price: parseFloat(o.price || '0'),
          status: o.status,
          created_at: o.booked_at,
        })),
        totalIncome,
        rideCount: orders.length,
      };
    } catch (error) {
      this.handleError(error);
      return { orders: [], totalIncome: 0, rideCount: 0 };
    }
  }

  /**
   * Fetch transactions (commissions, bonuses) for a driver.
   * Uses POST /v2/parks/driver-profiles/transactions/list
   */
  async fetchTransactions(driverId: string, from: string, to: string): Promise<{
    transactions: Array<{ id: string; amount: number; category: string; description: string }>;
    totalCommissions: number;
  }> {
    try {
      if (this.isCircuitBroken()) {
        return { transactions: [], totalCommissions: 0 };
      }

      const response = await this.requestWithRetry(
        '/v2/parks/driver-profiles/transactions/list',
        {
          query: {
            park: {
              id: this.parkId,
              driver_profile: { id: driverId },
              transaction: {
                event_at: { from, to },
              },
            },
          },
          limit: 1000,
        },
      );

      this.resetCircuitBreaker();

      const transactions = response.data?.transactions || [];
      const totalCommissions = transactions.reduce(
        (sum: number, t: { amount: string }) => sum + parseFloat(t.amount || '0'),
        0,
      );

      return {
        transactions: transactions.map((t: { id: string; amount: string; category_id: string; description: string }) => ({
          id: t.id,
          amount: parseFloat(t.amount || '0'),
          category: t.category_id,
          description: t.description,
        })),
        totalCommissions,
      };
    } catch (error) {
      this.handleError(error);
      return { transactions: [], totalCommissions: 0 };
    }
  }

  /**
   * Fetch vehicles list from Yandex Fleet.
   * Uses POST /v1/parks/cars/list
   */
  async fetchVehicles(): Promise<
    Array<{ id: string; brand: string; model: string; year: number; mileage: number }>
  > {
    try {
      if (this.isCircuitBroken()) return [];

      const response = await this.requestWithRetry('/v1/parks/cars/list', {
        query: { park: { id: this.parkId } },
        limit: 100,
        offset: 0,
      });

      this.resetCircuitBreaker();

      return (response.data?.cars || []).map(
        (c: { id: string; brand: string; model: string; year: number; mileage: number }) => ({
          id: c.id,
          brand: c.brand,
          model: c.model,
          year: c.year,
          mileage: c.mileage || 0,
        }),
      );
    } catch (error) {
      this.handleError(error);
      return [];
    }
  }

  /**
   * HTTP request with exponential backoff retry (3 attempts).
   */
  private async requestWithRetry(
    url: string,
    data: Record<string, unknown>,
    maxRetries = 3,
  ) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.client.post(url, data);
      } catch (error: unknown) {
        const axiosError = error as { response?: { status?: number } };
        if (axiosError.response?.status === 429) {
          const backoff = attempt * 5000; // 5s, 10s, 15s
          this.logger.warn(`Rate limited (429). Backing off ${backoff}ms (attempt ${attempt})`);
          await this.sleep(backoff);
          continue;
        }

        if (attempt === maxRetries) throw error;

        const backoff = Math.pow(2, attempt) * 1000;
        this.logger.warn(`Request failed, retry in ${backoff}ms (attempt ${attempt})`);
        await this.sleep(backoff);
      }
    }
    throw new Error('Max retries exceeded');
  }

  private isCircuitBroken(): boolean {
    return this.consecutiveErrors >= this.MAX_ERRORS;
  }

  private resetCircuitBreaker(): void {
    this.consecutiveErrors = 0;
  }

  private handleError(error: unknown): void {
    this.consecutiveErrors++;
    const axiosError = error as { response?: { status?: number }; message?: string };
    this.logger.error(
      `Yandex Fleet API error (consecutive: ${this.consecutiveErrors}): ${axiosError.message || 'Unknown'}`,
    );

    if (this.isCircuitBroken()) {
      this.logger.error('Circuit breaker OPEN — stopping Yandex requests');
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
