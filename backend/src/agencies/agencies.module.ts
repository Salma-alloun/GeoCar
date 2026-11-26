import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgenciesService } from './agencies.service';
import { AgenciesController } from './agencies.controller';
import { Agency } from './entities/agency.entity';
import { AgencyAccount } from '../agency-accounts/entities/agency-account.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Agency, AgencyAccount])], // <-- Ajout ici
  controllers: [AgenciesController],
  providers: [AgenciesService],
})
export class AgenciesModule {}