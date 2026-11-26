import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { GpsHistory } from './entities/gps-history.entity';
import { Vehicle } from '../vehicles/entities/vehicle.entity'; // <-- AJOUT
import { GpsHistoryController } from './gps-history.controller';
import { GpsHistoryService } from './gps-history.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([GpsHistory, Vehicle]), // <-- AJOUT DE VEHICLE
  ],
  controllers: [GpsHistoryController],
  providers: [GpsHistoryService],
  exports: [GpsHistoryService],
})
export class GpsHistoryModule {}