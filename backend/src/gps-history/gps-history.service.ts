import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GpsHistory } from './entities/gps-history.entity';
import { CreateGpsHistoryDto } from './dto/create-gps-history.dto';

@Injectable()
export class GpsHistoryService {
  constructor(
    @InjectRepository(GpsHistory)
    private readonly gpsHistoryRepository: Repository<GpsHistory>,
  ) {}

  async create(dto: CreateGpsHistoryDto) {
    const recordedAt = dto.recorded_at ? new Date(dto.recorded_at) : new Date();
    if (isNaN(recordedAt.getTime())) throw new BadRequestException('Date GPS invalide.');

    const gpsHistory = await this.gpsHistoryRepository.query(
      `
      INSERT INTO gps_history (vehicle_id, position, recorded_at)
      VALUES ($1, ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography, $4)
      RETURNING id, vehicle_id, ST_AsText(position::geometry) AS position, recorded_at
      `,
      [dto.vehicle_id, dto.longitude, dto.latitude, recordedAt],
    );
    return gpsHistory[0];
  }

  async findAll() {
    return await this.gpsHistoryRepository
      .createQueryBuilder('gps')
      .select(['gps.id', 'gps.vehicle_id', 'gps.recorded_at'])
      .addSelect('ST_X(gps.position::geometry)', 'longitude')
      .addSelect('ST_Y(gps.position::geometry)', 'latitude')
      .orderBy('gps.recorded_at', 'DESC')
      .getRawAndEntities()
      .then((result) =>
        result.raw.map((item: any) => ({
          id: item.gps_id,
          vehicle_id: item.gps_vehicle_id,
          longitude: Number(item.longitude),
          latitude: Number(item.latitude),
          recorded_at: item.gps_recorded_at,
        })),
      );
  }

  async findByVehicle(vehicleId: string) {
    const vehicleExists = await this.gpsHistoryRepository.manager.query(
      'SELECT id FROM vehicles WHERE id = $1',
      [vehicleId],
    );
    if (vehicleExists.length === 0) throw new NotFoundException(`Véhicule avec l'ID ${vehicleId} introuvable.`);

    return await this.gpsHistoryRepository
      .createQueryBuilder('gps')
      .select(['gps.id', 'gps.vehicle_id', 'gps.recorded_at'])
      .addSelect('ST_X(gps.position::geometry)', 'longitude')
      .addSelect('ST_Y(gps.position::geometry)', 'latitude')
      .where('gps.vehicle_id = :vehicleId', { vehicleId })
      .orderBy('gps.recorded_at', 'DESC')
      .getRawAndEntities()
      .then((result) =>
        result.raw.map((item: any) => ({
          id: item.gps_id,
          vehicle_id: item.gps_vehicle_id,
          longitude: Number(item.longitude),
          latitude: Number(item.latitude),
          recorded_at: item.gps_recorded_at,
        })),
      );
  }

  async remove(id: string) {
    const gps = await this.gpsHistoryRepository.findOne({ where: { id } });
    if (!gps) throw new NotFoundException(`Position GPS avec l'ID ${id} introuvable.`);
    await this.gpsHistoryRepository.remove(gps);
    return { message: 'Position GPS supprimée avec succès.' };
  }
}