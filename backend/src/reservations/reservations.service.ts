import {
  Injectable, NotFoundException, BadRequestException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, MoreThan, Not } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';

import { Reservation, ReservationStatus, PaymentStatus } from './entities/reservation.entity';
import { Vehicle } from '../vehicles/entities/vehicle.entity';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
    @InjectRepository(Vehicle)
    private readonly vehicleRepository: Repository<Vehicle>,
  ) {}

  private validateDates(startDate: Date, endDate: Date) {
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate <= startDate) {
      throw new BadRequestException('La date de fin doit être supérieure à la date de début.');
    }
  }

  async create(dto: CreateReservationDto, userId: string) {
    const startDate = new Date(dto.start_date);
    const endDate = new Date(dto.end_date);

    this.validateDates(startDate, endDate);

    const vehicle = await this.vehicleRepository.findOne({ where: { id: dto.vehicle_id } });
    if (!vehicle) throw new NotFoundException('Véhicule introuvable.');

    const overlappingReservation = await this.reservationRepository.findOne({
      where: {
        vehicle_id: dto.vehicle_id,
        status: Not(ReservationStatus.CANCELLED),
        start_date: LessThan(endDate),
        end_date: MoreThan(startDate),
      },
    });

    if (overlappingReservation) {
      throw new ConflictException('Ce véhicule est déjà réservé sur cette période.');
    }

    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const total_price = diffDays * parseFloat(vehicle.daily_price);

    const payment_deadline = new Date();
    payment_deadline.setMinutes(payment_deadline.getMinutes() + 15);

    const reservation = this.reservationRepository.create({
      user_id: userId,
      vehicle_id: dto.vehicle_id,
      start_date: startDate,
      end_date: endDate,
      total_price: total_price.toString(),
      status: ReservationStatus.PENDING,
      payment_status: PaymentStatus.UNPAID,
      payment_deadline: payment_deadline,
    });

    return await this.reservationRepository.save(reservation);
  }

  // ✅ Paiement : Voiture passe en RENTED
  async payReservation(id: string) {
    const reservation = await this.findOne(id);

    if (reservation.payment_status === PaymentStatus.PAID) {
      throw new BadRequestException('Cette réservation est déjà payée.');
    }

    if (reservation.payment_deadline && new Date() > reservation.payment_deadline) {
      throw new BadRequestException('Le délai de paiement est expiré. La réservation est annulée.');
    }

    reservation.payment_status = PaymentStatus.PAID;
    reservation.status = ReservationStatus.CONFIRMED;
    await this.reservationRepository.save(reservation);

    await this.vehicleRepository.update(reservation.vehicle_id, { status: 'RENTED' });

    return reservation;
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async cancelExpiredReservations() {
    const now = new Date();

    const result = await this.reservationRepository
      .createQueryBuilder()
      .update(Reservation)
      .set({ status: ReservationStatus.CANCELLED })
      .where('status = :status', { status: ReservationStatus.PENDING })
      .andWhere('payment_status = :payment', { payment: PaymentStatus.UNPAID })
      .andWhere('payment_deadline < :now', { now })
      .execute();

    if (result.affected && result.affected > 0) {
      console.log(`✅ ${result.affected} réservation(s) non payée(s) annulée(s) automatiquement.`);
    }
  }

  // ✅ Fin de location : La voiture redevient AVAILABLE
  @Cron(CronExpression.EVERY_MINUTE)
  async autoCompleteExpiredReservations() {
    const now = new Date();

    const expiredReservations = await this.reservationRepository.find({
      where: [
        { status: ReservationStatus.CONFIRMED, end_date: LessThan(now) },
        { status: ReservationStatus.ONGOING, end_date: LessThan(now) },
      ],
    });

    if (expiredReservations.length === 0) return;

    for (const reservation of expiredReservations) {
      reservation.status = ReservationStatus.COMPLETED;
      await this.reservationRepository.save(reservation);

      await this.vehicleRepository.update(reservation.vehicle_id, {
        status: 'AVAILABLE',
      });

      console.log(`⏰ Réservation ${reservation.id} terminée automatiquement (date de fin dépassée).`);
    }
  }

  async findAll() {
    return await this.reservationRepository.find({ order: { created_at: 'DESC' } });
  }

  async findOne(id: string) {
    const reservation = await this.reservationRepository.findOne({ where: { id } });
    if (!reservation) throw new NotFoundException(`Réservation avec l'ID ${id} introuvable.`);
    return reservation;
  }

  async update(id: string, dto: UpdateReservationDto) {
    const reservation = await this.findOne(id);
    if (dto.status !== undefined) reservation.status = dto.status;
    return await this.reservationRepository.save(reservation);
  }

  async remove(id: string) {
    const reservation = await this.findOne(id);
    await this.reservationRepository.remove(reservation);
    return { message: 'Réservation supprimée avec succès.' };
  }

  async findAllForUser(userId: string) {
    const query = `
      SELECT 
        r.*,
        v.brand as vehicle_brand,
        v.model as vehicle_model,
        v.registration_number,
        v.daily_price
      FROM reservations r
      LEFT JOIN vehicles v ON r.vehicle_id = v.id
      WHERE r.user_id = $1
      ORDER BY r.created_at DESC
    `;
    return this.reservationRepository.query(query, [userId]);
  }

  async findByAgency(agencyId: string) {
    const query = `
      SELECT 
        r.*,
        v.brand as vehicle_brand,
        v.model as vehicle_model,
        v.registration_number,
        u.full_name as user_name
      FROM reservations r
      LEFT JOIN vehicles v ON r.vehicle_id = v.id
      LEFT JOIN users u ON r.user_id = u.id
      WHERE v.agency_id = $1
      ORDER BY r.created_at DESC
    `;
    return this.reservationRepository.query(query, [agencyId]);
  }

  async startReservation(id: string) {
    const reservation = await this.findOne(id);

    if (reservation.status !== ReservationStatus.CONFIRMED) {
      throw new BadRequestException('La réservation doit être payée et confirmée pour démarrer.');
    }

    reservation.status = ReservationStatus.ONGOING;
    await this.reservationRepository.save(reservation);

    return reservation;
  }

  async stopReservation(id: string) {
    const reservation = await this.findOne(id);
    if (reservation.status !== ReservationStatus.ONGOING) {
      throw new BadRequestException("La réservation n'est pas en cours de suivi.");
    }
    reservation.status = ReservationStatus.CONFIRMED;
    return this.reservationRepository.save(reservation);
  }

  async endReservation(id: string) {
    const reservation = await this.findOne(id);

    if (reservation.status !== ReservationStatus.ONGOING) {
      throw new BadRequestException('La réservation n\'est pas en cours.');
    }

    reservation.status = ReservationStatus.COMPLETED;
    await this.reservationRepository.save(reservation);

    await this.vehicleRepository.update(reservation.vehicle_id, { status: 'AVAILABLE' });

    return reservation;
  }

  // ✅ CORRECTION ICI : On affiche les voitures si la réservation est CONFIRMED ou ONGOING
  async findRentedVehiclesByAgency(agencyId: string) {
    const query = `
      SELECT 
        v.id,
        v.brand,
        v.model,
        v.registration_number,
        ST_Y(v.current_location::geometry) as current_lat,
        ST_X(v.current_location::geometry) as current_lon,
        r.id as reservation_id,
        u.full_name as client_name,
        r.end_date
      FROM vehicles v
      JOIN reservations r ON r.vehicle_id = v.id
      JOIN users u ON r.user_id = u.id
      WHERE v.agency_id = $1 
        AND r.status IN ('ONGOING', 'CONFIRMED') 
    `;
    return this.reservationRepository.query(query, [agencyId]);
  }
}