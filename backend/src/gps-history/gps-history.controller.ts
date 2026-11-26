import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Req,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { GpsHistoryService } from './gps-history.service';
import { CreateGpsHistoryDto } from './dto/create-gps-history.dto';
import { Vehicle } from '../vehicles/entities/vehicle.entity';

@Controller('gps-history')
export class GpsHistoryController {
  constructor(
    private readonly gpsHistoryService: GpsHistoryService,
    @InjectRepository(Vehicle) private vehicleRepo: Repository<Vehicle>,
  ) {}

  @Post()
  create(@Body() dto: CreateGpsHistoryDto) {
    return this.gpsHistoryService.create(dto);
  }

  @Get()
  findAll() {
    return this.gpsHistoryService.findAll();
  }

  // ⚠️ IMPORTANT : Cette route doit être avant 'vehicle/:vehicleId'
  @Get('manager/vehicle/:vehicleId')
  async getManagerVehicleHistory(
    @Param('vehicleId') vehicleId: string,
    @Req() req: any,
  ) {
    const agencyId = req.user?.agency_id;
    if (!agencyId) throw new UnauthorizedException('Agency ID manquant.');

    const vehicle = await this.vehicleRepo.findOne({
      where: { id: vehicleId, agency_id: agencyId },
    });
    if (!vehicle) throw new NotFoundException('Véhicule introuvable ou non autorisé.');

    return this.gpsHistoryService.findByVehicle(vehicleId);
  }

  @Get('vehicle/:vehicleId')
  findByVehicle(@Param('vehicleId') vehicleId: string) {
    return this.gpsHistoryService.findByVehicle(vehicleId);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.gpsHistoryService.remove(id);
  }
}