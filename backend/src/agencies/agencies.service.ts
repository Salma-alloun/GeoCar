import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, QueryFailedError } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { Agency } from './entities/agency.entity';
import { AgencyAccount } from '../agency-accounts/entities/agency-account.entity';
import { CreateAgencyDto } from './dto/create-agency.dto';
import { UpdateAgencyDto } from './dto/update-agency.dto';

@Injectable()
export class AgenciesService {
  constructor(
    @InjectRepository(Agency)
    private readonly agencyRepository: Repository<Agency>,
    private readonly dataSource: DataSource,
  ) {}
   
  async create(dto: CreateAgencyDto): Promise<Agency> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const agency = queryRunner.manager.create(Agency, {
        name: dto.name,
        address: dto.address || "Maroc",
        phone: dto.phone ?? null,
        email: dto.email ?? null,
      });
      const savedAgency = await queryRunner.manager.save(agency);

      // CORRECTION ICI : On utilise ST_MakePoint au lieu de ST_GeogFromGeoJSON
      if (dto.location && dto.location.coordinates) {
        const lon = dto.location.coordinates[0];
        const lat = dto.location.coordinates[1];
        
        await queryRunner.manager.query(
          `UPDATE agencies 
           SET location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
           WHERE id = $3`,
          [lon, lat, savedAgency.id],
        );
      }

      const hashedPassword = await bcrypt.hash(dto.manager_password, 10);

      const manager = queryRunner.manager.create(AgencyAccount, {
        agency_id: savedAgency.id,
        full_name: dto.manager_full_name,
        email: dto.manager_email,
        password_hash: hashedPassword,
        role: 'MANAGER',
      });
      await queryRunner.manager.save(manager);

      await queryRunner.commitTransaction();
      return this.findOne(savedAgency.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (
        error instanceof QueryFailedError &&
        (error as any).driverError?.code === '23505'
      ) {
        throw new ConflictException('Un compte avec cet email existe déjà.');
      }
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  findAll(): Promise<Agency[]> {
    return this.agencyRepository.find({ order: { id: 'DESC' } });
  }

  async findOne(id: string): Promise<Agency> {
    const agency = await this.agencyRepository.findOne({ where: { id } });
    if (!agency) throw new NotFoundException('Agence introuvable');
    return agency;
  }

  async update(id: string, dto: UpdateAgencyDto): Promise<Agency> {
    const agency = await this.findOne(id);
    if (dto.name !== undefined) agency.name = dto.name;
    if (dto.address !== undefined) agency.address = dto.address;
    if (dto.phone !== undefined) agency.phone = dto.phone;
    if (dto.email !== undefined) agency.email = dto.email;
    
    await this.agencyRepository.save(agency);

    if (dto.location && dto.location.coordinates) {
      const lon = dto.location.coordinates[0];
      const lat = dto.location.coordinates[1];
      await this.agencyRepository.query(
        `UPDATE agencies 
         SET location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
         WHERE id = $3`,
        [lon, lat, id],
      );
    }
    return this.findOne(id);
  }

  async remove(id: string): Promise<{ message: string }> {
    const agency = await this.findOne(id);
    await this.agencyRepository.remove(agency);
    return { message: 'Agence supprimée avec succès' };
  }

  async findNearbyAgencies(lat: number, lon: number, radiusInMeters: number = 15000) {
    const query = `
      SELECT 
        a.id, a.name, a.address,
        ST_Distance(a.location, ST_GeogFromText('POINT(${lon} ${lat})')) as distance
      FROM agencies a
      WHERE a.location IS NOT NULL
        AND ST_DWithin(
          a.location, 
          ST_GeogFromText('POINT(${lon} ${lat})'), 
          ${radiusInMeters}
        )
      ORDER BY distance ASC
    `;
    return this.agencyRepository.query(query);
  }
  
  async findClosestAgency(lat: number, lon: number) {
    const query = `
      SELECT 
        a.id, a.name, a.address,
        ST_Distance(a.location, ST_GeogFromText('POINT(${lon} ${lat})')) as distance
      FROM agencies a
      WHERE a.location IS NOT NULL
      ORDER BY distance ASC
      LIMIT 1
    `;
    const result = await this.agencyRepository.query(query);
    return result.length > 0 ? result[0] : null;
  }
}