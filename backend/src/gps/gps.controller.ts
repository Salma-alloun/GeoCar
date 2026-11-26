import { Controller, Post, Body } from '@nestjs/common';
import { GpsService } from './gps.service';

@Controller('gps')
export class GpsController {
  constructor(private readonly gpsService: GpsService) {}

  @Post()
  async sendPosition(@Body() body: { reservation_id: string; lat: number; lon: number }) {
    return this.gpsService.sendPosition(body.reservation_id, body.lat, body.lon);
  }
}