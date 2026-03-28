import { Module } from '@nestjs/common';
import { CarsController } from './cars.controller';
import { OracleModule } from '../oracle/oracle.module';
import { SyncModule } from '../sync/sync.module';

@Module({
  imports: [OracleModule, SyncModule],
  controllers: [CarsController],
})
export class CarsModule {}
