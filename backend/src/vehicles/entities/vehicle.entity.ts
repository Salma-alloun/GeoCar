
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('vehicles')
export class Vehicle {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'bigint' })
  agency_id: string;

  @Column({ type: 'varchar', length: 80 })
  brand: string;

  @Column({ type: 'varchar', length: 100 })
  model: string;

  @Column({ type: 'varchar', length: 30, unique: true })
  registration_number: string;

  @Column({ type: 'integer', nullable: true })
  year: number | null;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  daily_price: string;

  @Column({ type: 'varchar', length: 30, default: 'AVAILABLE' })
  status: string;

  @Column({
    type: 'geography',
    spatialFeatureType: 'Point',
    srid: 4326,
    nullable: true,
  })
  current_location: {
    type: 'Point';
    coordinates: [number, number];
  } | null;

  @Column({ type: 'timestamptz', nullable: true })
  last_position_at: Date | null;

  @Column({
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_at: Date;
}
