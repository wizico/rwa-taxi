import { Controller, Get, Param, Post } from '@nestjs/common';
import { OracleService } from '../oracle/oracle.service';
import { SyncService } from '../sync/sync.service';
import type { CarOracleData, PlatformStats } from '../common/types';

@Controller('api')
export class CarsController {
  constructor(
    private readonly oracle: OracleService,
    private readonly sync: SyncService,
  ) {}

  /**
   * GET /api/cars — List all tokenized cars with latest oracle data.
   */
  @Get('cars')
  getCars(): CarOracleData[] {
    return this.oracle.getAllData();
  }

  /**
   * GET /api/cars/:id — Car detail with oracle data.
   */
  @Get('cars/:id')
  getCar(@Param('id') id: string): CarOracleData | { error: string } {
    const car = this.oracle.getCarData(id);
    if (!car) return { error: 'Car not found' };
    return car;
  }

  /**
   * GET /api/stats — Platform-wide aggregates.
   */
  @Get('stats')
  getStats(): PlatformStats {
    const cars = this.oracle.getAllData();
    const totalFleetValue = cars.reduce((s, c) => s + c.tokenPrice * c.totalTokens, 0);
    const avgApy =
      cars.length > 0
        ? cars.reduce((s, c) => s + c.apyPercent, 0) / cars.length
        : 0;

    return {
      totalFleetValue,
      activeInvestors: 1247, // Mock
      avgApy: Math.round(avgApy * 10) / 10,
      carsTokenized: cars.length,
      totalYieldPaid: 385000, // Mock
    };
  }

  /**
   * GET /api/oracle/latest/:carId — Latest on-chain oracle data for a car.
   */
  @Get('oracle/latest/:carId')
  getOracleData(@Param('carId') carId: string) {
    const data = this.oracle.getCarData(carId);
    if (!data) return { error: 'No oracle data for this car' };
    return {
      ...data,
      source: 'yandex_fleet_api',
      network: 'solana_devnet',
    };
  }

  /**
   * POST /api/sync — Manually trigger a Yandex Fleet sync.
   */
  @Post('sync')
  async triggerSync() {
    const result = await this.sync.triggerManualSync();
    return {
      message: 'Sync completed',
      ...result,
      timestamp: new Date().toISOString(),
    };
  }
}
