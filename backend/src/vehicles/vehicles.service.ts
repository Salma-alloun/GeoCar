import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Vehicle } from './entities/vehicle.entity';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';

@Injectable()
export class VehiclesService {
  constructor(
    @InjectRepository(Vehicle)
    private readonly vehicleRepository: Repository<Vehicle>,
  ) {}

    // Pour toutes les voitures disponibles
  async findAvailable(): Promise<any[]> {
    const query = `
      SELECT 
        v.id, v.brand, v.model, v.daily_price, v.status,
        a.name as agency_name,
        a.address as agency_address,
        ST_Y(v.current_location::geometry) as latitude,
        ST_X(v.current_location::geometry) as longitude
      FROM vehicles v
      LEFT JOIN agencies a ON v.agency_id = a.id
      WHERE v.status = 'AVAILABLE' AND v.current_location IS NOT NULL
    `;
    return this.vehicleRepository.query(query);
  }

  // Pour les voitures dans un rayon
  async findAvailableNearby(lat: number, lon: number, radiusInMeters: number = 5000) {
    const query = `
      SELECT 
        v.id, v.brand, v.model, v.daily_price,
        a.name as agency_name,
        a.address as agency_address,
        ST_Y(v.current_location::geometry) as latitude,
        ST_X(v.current_location::geometry) as longitude,
        ST_Distance(v.current_location, ST_GeogFromText('POINT(${lon} ${lat})')) as distance_meters
      FROM vehicles v
      LEFT JOIN agencies a ON v.agency_id = a.id
      WHERE v.status = 'AVAILABLE' 
        AND v.current_location IS NOT NULL
        AND ST_DWithin(v.current_location, ST_GeogFromText('POINT(${lon} ${lat})'), ${radiusInMeters})
      ORDER BY distance_meters ASC
    `;
    return this.vehicleRepository.query(query);
  }

  findAll(): Promise<Vehicle[]> {
    return this.vehicleRepository.find();
  }

  findOne(id: string): Promise<Vehicle | null> {
    return this.vehicleRepository.findOneBy({ id });
  }

  create(createVehicleDto: CreateVehicleDto): Promise<Vehicle> {
    const vehicle = this.vehicleRepository.create({ ...createVehicleDto });
    return this.vehicleRepository.save(vehicle) as Promise<Vehicle>;
  }

  async update(id: string, updateVehicleDto: UpdateVehicleDto): Promise<Vehicle | null> {
    const vehicle = await this.findOne(id);
    if (!vehicle) return null;
    Object.assign(vehicle, updateVehicleDto);
    return this.vehicleRepository.save(vehicle);
  }

  async remove(id: string): Promise<boolean> {
    const vehicle = await this.findOne(id);
    if (!vehicle) return false;
    await this.vehicleRepository.remove(vehicle);
    return true;
  }

    // NOUVELLES MÉTHODES POUR LE MANAGER
  async findByAgency(agencyId: string) {
    return this.vehicleRepository.find({ where: { agency_id: agencyId } });
  }

  async createWithLocation(dto: any) {
    const vehicle = this.vehicleRepository.create({
      agency_id: dto.agency_id,
      brand: dto.brand,
      model: dto.model,
      registration_number: dto.registration_number,
      daily_price: dto.daily_price,
      status: 'AVAILABLE',
    });
    const saved = await this.vehicleRepository.save(vehicle);

    // Mise à jour de la position avec PostGIS
    if (dto.location && dto.location.coordinates) {
      const lon = dto.location.coordinates[0];
      const lat = dto.location.coordinates[1];
      await this.vehicleRepository.query(
        `UPDATE vehicles SET current_location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3`,
        [lon, lat, saved.id],
      );
    }
    return saved;
  }
}