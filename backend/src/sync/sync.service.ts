import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { YandexFleetService } from '../yandex-fleet/yandex-fleet.service';
import { OracleService } from '../oracle/oracle.service';
import { CarOracleData } from '../common/types';

/**
 * Mock car data for demo purposes.
 * In production, this would come from the database.
 */
const FLEET_CARS: Omit<CarOracleData, 'lastUpdated'>[] = [
  {
    carId: '1', make: 'Toyota', model: 'Camry 70', year: 2023,
    totalIncome: 34800, totalMileage: 142500, totalRides: 8420,
    dailyIncome: 185, apyPercent: 22.4, status: 'active',
    tokenPrice: 50, totalTokens: 1000, soldTokens: 847,
  },
  {
    carId: '2', make: 'Hyundai', model: 'Sonata', year: 2024,
    totalIncome: 25400, totalMileage: 98300, totalRides: 5890,
    dailyIncome: 165, apyPercent: 19.8, status: 'funding',
    tokenPrice: 65, totalTokens: 800, soldTokens: 612,
  },
  {
    carId: '3', make: 'Kia', model: 'K5', year: 2023,
    totalIncome: 33200, totalMileage: 156200, totalRides: 9150,
    dailyIncome: 175, apyPercent: 21.1, status: 'active',
    tokenPrice: 55, totalTokens: 900, soldTokens: 900,
  },
  {
    carId: '4', make: 'Chevrolet', model: 'Malibu', year: 2022,
    totalIncome: 28300, totalMileage: 210400, totalRides: 12300,
    dailyIncome: 140, apyPercent: 16.5, status: 'completed',
    tokenPrice: 40, totalTokens: 1200, soldTokens: 1200,
  },
  {
    carId: '5', make: 'Toyota', model: 'Corolla', year: 2024,
    totalIncome: 13200, totalMileage: 45200, totalRides: 2680,
    dailyIncome: 150, apyPercent: 17.2, status: 'funding',
    tokenPrice: 45, totalTokens: 1100, soldTokens: 340,
  },
  {
    carId: '6', make: 'Hyundai', model: 'Elantra', year: 2023,
    totalIncome: 30300, totalMileage: 128700, totalRides: 7520,
    dailyIncome: 160, apyPercent: 20.3, status: 'active',
    tokenPrice: 42, totalTokens: 950, soldTokens: 780,
  },
];

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private readonly yandexFleet: YandexFleetService,
    private readonly oracle: OracleService,
  ) {}

  /**
   * Runs on startup to seed initial oracle data.
   */
  async onModuleInit() {
    this.logger.log('Seeding initial oracle data...');
    await this.seedOracleData();
  }

  /**
   * Cron job: sync Yandex Fleet data every 30 minutes.
   */
  @Cron(CronExpression.EVERY_30_MINUTES)
  async handleSync() {
    this.logger.log('Starting Yandex Fleet sync...');

    try {
      // In production, we'd fetch from Yandex and update oracle
      // For demo, we add small random changes to simulate live data
      await this.syncWithRandomUpdates();
      this.logger.log('Sync completed successfully');
    } catch (error) {
      const err = error as { message?: string };
      this.logger.error(`Sync failed: ${err.message}`);
    }
  }

  /**
   * Manual trigger for sync (called via API).
   */
  async triggerManualSync(): Promise<{ synced: number }> {
    await this.syncWithRandomUpdates();
    return { synced: FLEET_CARS.length };
  }

  /**
   * Seed initial data into oracle store.
   */
  private async seedOracleData() {
    for (const car of FLEET_CARS) {
      await this.oracle.publishCarData({
        ...car,
        lastUpdated: new Date().toISOString(),
      });
    }
    this.logger.log(`Seeded ${FLEET_CARS.length} cars into oracle`);
  }

  /**
   * Simulate live data changes for demo.
   */
  private async syncWithRandomUpdates() {
    for (const car of FLEET_CARS) {
      const existing = this.oracle.getCarData(car.carId);
      const incomeIncrease = Math.floor(Math.random() * 50) + 10;
      const mileageIncrease = Math.floor(Math.random() * 200) + 50;
      const ridesIncrease = Math.floor(Math.random() * 10) + 2;

      await this.oracle.publishCarData({
        ...car,
        totalIncome: (existing?.totalIncome ?? car.totalIncome) + incomeIncrease,
        totalMileage: (existing?.totalMileage ?? car.totalMileage) + mileageIncrease,
        totalRides: (existing?.totalRides ?? car.totalRides) + ridesIncrease,
        lastUpdated: new Date().toISOString(),
      });
    }
  }
}
