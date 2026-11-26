import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Agency } from '../agencies/entities/agency.entity';
import { Vehicle } from '../vehicles/entities/vehicle.entity';
import { Reservation } from '../reservations/entities/reservation.entity';

@Injectable()
export class AdminAccountsService {
  constructor(
    @InjectRepository(Agency) private agencyRepo: Repository<Agency>,
    @InjectRepository(Vehicle) private vehicleRepo: Repository<Vehicle>,
    @InjectRepository(Reservation) private reservationRepo: Repository<Reservation>,
  ) {}

  async getStats() {
    const agencies = await this.agencyRepo.count();
    const vehicles = await this.vehicleRepo.count();
    const reservations = await this.reservationRepo.count();
    
    return { agencies, vehicles, reservations };
  }
}