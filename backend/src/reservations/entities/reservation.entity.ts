import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
} from 'typeorm';

export enum ReservationStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  ONGOING = 'ONGOING', // <-- AJOUTER ICI
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

export enum PaymentStatus {
  UNPAID = 'UNPAID',
  PAID = 'PAID',
  REFUNDED = 'REFUNDED',
}

@Entity('reservations')
export class Reservation {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'bigint' })
  user_id: string;

  @Column({ type: 'bigint' })
  vehicle_id: string;

  @Column({ type: 'timestamptz' })
  start_date: Date;

  @Column({ type: 'timestamptz' })
  end_date: Date;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  total_price: string;

  @Column({ type: 'varchar', length: 30, default: ReservationStatus.PENDING })
  status: ReservationStatus;

  // NOUVEAUX CHAMPS
  @Column({ type: 'varchar', length: 20, default: PaymentStatus.UNPAID })
  payment_status: PaymentStatus;

  @Column({ type: 'timestamptz', nullable: true })
  payment_deadline: Date | null;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;
}