import { Module } from '@nestjs/common';
import { SyncService } from './sync.service';
import { YandexFleetModule } from '../yandex-fleet/yandex-fleet.module';
import { OracleModule } from '../oracle/oracle.module';

@Module({
  imports: [YandexFleetModule, OracleModule],
  providers: [SyncService],
  exports: [SyncService],
})
export class SyncModule {}
