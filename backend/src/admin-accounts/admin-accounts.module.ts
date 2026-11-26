import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminAccount } from './entities/admin-account.entity';
import { Agency } from '../agencies/entities/agency.entity';
import { Vehicle } from '../vehicles/entities/vehicle.entity';
import { Reservation } from '../reservations/entities/reservation.entity';

import { AdminAccountsService } from './admin-accounts.service';
import { AdminAccountsController } from './admin-accounts.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([AdminAccount, Agency, Vehicle, Reservation])
  ],
  controllers: [AdminAccountsController],
  providers: [AdminAccountsService],
  exports: [AdminAccountsService],
})
export class AdminAccountsModule {}