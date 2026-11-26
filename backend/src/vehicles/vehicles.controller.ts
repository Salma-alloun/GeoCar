import { Controller, Get, Post, Patch, Delete, Body, Param, Query, NotFoundException, Req, UnauthorizedException } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';

@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  // 1. ROUTES FIXES D'ABORD
  @Get('available')
  findAvailable() {
    return this.vehiclesService.findAvailable();
  }

  @Get('nearby')
  findNearby(
    @Query('lat') lat: string,
    @Query('lon') lon: string,
    @Query('radius') radius: string = '5000',
  ) {
    return this.vehiclesService.findAvailableNearby(
      parseFloat(lat),
      parseFloat(lon),
      parseFloat(radius),
    );
  }

  // 2. NOUVELLES ROUTES MANAGER (doivent être avant :id)
  @Get('manager')
  async findManagerVehicles(@Req() req: any) {
    const agencyId = req.user?.agency_id;
    if (!agencyId) throw new UnauthorizedException('Agency ID manquant.');
    return this.vehiclesService.findByAgency(agencyId);
  }

  @Post('manager')
  async createManagerVehicle(@Body() dto: any, @Req() req: any) {
    const agencyId = req.user?.agency_id;
    if (!agencyId) throw new UnauthorizedException('Agency ID manquant.');
    
    dto.agency_id = agencyId; // On force l'agency_id du manager
    return this.vehiclesService.createWithLocation(dto);
  }

  // 3. ROUTES DYNAMIQUES ENSUITE
  @Get()
  findAll() {
    return this.vehiclesService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const vehicle = await this.vehiclesService.findOne(id);
    if (!vehicle) throw new NotFoundException('Voiture introuvable');
    return vehicle;
  }

  @Post()
  create(@Body() createVehicleDto: CreateVehicleDto) {
    return this.vehiclesService.create(createVehicleDto);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateVehicleDto: UpdateVehicleDto) {
    const vehicle = await this.vehiclesService.update(id, updateVehicleDto);
    if (!vehicle) throw new NotFoundException('Voiture introuvable');
    return vehicle;
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    const deleted = await this.vehiclesService.remove(id);
    if (!deleted) throw new NotFoundException('Voiture introuvable');
    return { message: 'Voiture supprimée avec succès' };
  }
}