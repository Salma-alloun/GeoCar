import {
  Controller, Get, Post, Body, Param, Patch, Delete, Req, UnauthorizedException
} from '@nestjs/common';

import { ReservationsService } from './reservations.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  private getUserIdFromToken(req: any): string {
    if (!req.user || !req.user.sub) {
      throw new UnauthorizedException('Utilisateur non authentifié.');
    }
    return req.user.sub;
  }

  @Post()
  create(@Body() dto: CreateReservationDto, @Req() req: any) {
    const userId = this.getUserIdFromToken(req);
    return this.reservationsService.create(dto, userId);
  }

  @Get()
  findAll(@Req() req: any) {
    const userId = this.getUserIdFromToken(req);
    return this.reservationsService.findAllForUser(userId);
  }

  // ⚠️ NOUVELLE ROUTE MANAGER (avant :id)
  @Get('manager')
  async findManagerReservations(@Req() req: any) {
    const agencyId = req.user?.agency_id;
    if (!agencyId) throw new UnauthorizedException('Agency ID manquant.');
    return this.reservationsService.findByAgency(agencyId);
  }
    // ⚠️ NOUVELLES ROUTES

  @Get('manager/rented-vehicles')
  async findRentedVehicles(@Req() req: any) {
    const agencyId = req.user?.agency_id;
    if (!agencyId) throw new UnauthorizedException('Agency ID manquant.');
    return this.reservationsService.findRentedVehiclesByAgency(agencyId);
  }

  @Patch(':id/start')
  start(@Param('id') id: string) {
    return this.reservationsService.startReservation(id);
  }

  @Patch(':id/end')
  end(@Param('id') id: string) {
    return this.reservationsService.endReservation(id);
  }
    @Patch(':id/stop')
stop(@Param('id') id: string) {
  return this.reservationsService.stopReservation(id);
}

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reservationsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateReservationDto) {
    return this.reservationsService.update(id, dto);
  }

  @Patch(':id/pay')
  pay(@Param('id') id: string) {
    return this.reservationsService.payReservation(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.reservationsService.remove(id);
  }
}