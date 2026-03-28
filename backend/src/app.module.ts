import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { YandexFleetModule } from './yandex-fleet/yandex-fleet.module';
import { OracleModule } from './oracle/oracle.module';
import { SyncModule } from './sync/sync.module';
import { CarsModule } from './cars/cars.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    YandexFleetModule,
    OracleModule,
    SyncModule,
    CarsModule,
  ],
})
export class AppModule {}
