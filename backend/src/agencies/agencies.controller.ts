import { 
  Controller, Get, Post, Patch, Delete, Body, Param, Req, Query, UnauthorizedException 
} from '@nestjs/common';
import { AgenciesService } from './agencies.service';
import { CreateAgencyDto } from './dto/create-agency.dto';
import { UpdateAgencyDto } from './dto/update-agency.dto';

@Controller('agencies')
export class AgenciesController {
  constructor(private readonly agenciesService: AgenciesService) {}

  @Post()
  create(@Body() dto: CreateAgencyDto) {
    return this.agenciesService.create(dto);
  }

  @Get()
  findAll() {
    return this.agenciesService.findAll();
  }

  // ⚠️ ROUTES FIXES EN PREMIER (AVANT :id)
  @Get('me')
  async getMyAgency(@Req() req: any) {
    console.log('=== /agencies/me ===');
    console.log('req.user:', req.user);
    
    const agencyId = req.user?.agency_id;
    if (!agencyId) {
      throw new UnauthorizedException('Agency ID manquant.');
    }
    return this.agenciesService.findOne(agencyId);
  }

  @Get('nearby')
  findNearby(
    @Query('lat') lat: string,
    @Query('lon') lon: string,
    @Query('radius') radius: string = '15000',
  ) {
    return this.agenciesService.findNearbyAgencies(
      parseFloat(lat),
      parseFloat(lon),
      parseFloat(radius),
    );
  }

  @Get('closest')
  findClosest(
    @Query('lat') lat: string,
    @Query('lon') lon: string,
  ) {
    return this.agenciesService.findClosestAgency(
      parseFloat(lat),
      parseFloat(lon),
    );
  }

  // ⚠️ ROUTE DYNAMIQUE EN DERNIER
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.agenciesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAgencyDto) {
    return this.agenciesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.agenciesService.remove(id);
  }
}