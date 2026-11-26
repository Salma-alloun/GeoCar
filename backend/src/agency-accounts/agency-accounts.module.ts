
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AgencyAccount } from './entities/agency-account.entity';
import { Agency } from '../agencies/entities/agency.entity';

import { AgencyAccountsController } from './agency-accounts.controller';
import { AgencyAccountsService } from './agency-accounts.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AgencyAccount,
      Agency,
    ]),
  ],
  controllers: [AgencyAccountsController],
  providers: [AgencyAccountsService],
  exports: [AgencyAccountsService],
})
export class AgencyAccountsModule {}
