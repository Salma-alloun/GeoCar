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

    // 1. Vérifier la voiture
    const vehicle = await this.vehicleRepository.findOne({ where: { id: dto.vehicle_id } });
    if (!vehicle) throw new NotFoundException('Véhicule introuvable.');

    // 2. Vérifier les conflits (on exclut les annulées)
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

    // 3. Calculer le prix
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const total_price = diffDays * parseFloat(vehicle.daily_price);

    // 4. Calculer la deadline (maintenant + 15 minutes)
    const payment_deadline = new Date();
    payment_deadline.setMinutes(payment_deadline.getMinutes() + 15);

    // 5. Créer la réservation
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

  // NOUVELLE MÉTHODE : Simuler le paiement
  async payReservation(id: string) {
    const reservation = await this.findOne(id);

    if (reservation.payment_status === PaymentStatus.PAID) {
      throw new BadRequestException('Cette réservation est déjà payée.');
    }

    // Vérifier si la deadline est dépassée
    if (reservation.payment_deadline && new Date() > reservation.payment_deadline) {
      throw new BadRequestException('Le délai de paiement est expiré. La réservation est annulée.');
    }

    reservation.payment_status = PaymentStatus.PAID;
    reservation.status = ReservationStatus.CONFIRMED;

    return await this.reservationRepository.save(reservation);
  }

  // CRON JOB : Annule les réservations non payées après 15 min
  @Cron(CronExpression.EVERY_MINUTE) // Tourne toutes les minutes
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

    // --- NOUVELLES MÉTHODES POUR LE SUIVI GPS ---

  async startReservation(id: string) {
    const reservation = await this.findOne(id);

    if (reservation.status !== ReservationStatus.CONFIRMED) {
      throw new BadRequestException('La réservation doit être payée et confirmée pour démarrer.');
    }

    reservation.status = ReservationStatus.ONGOING;
    await this.reservationRepository.save(reservation);

    // Mettre à jour le véhicule en RENTED (Optionnel, mais recommandé)
    await this.vehicleRepository.update(reservation.vehicle_id, { status: 'RENTED' });

    return reservation;
  }

  async endReservation(id: string) {
    const reservation = await this.findOne(id);

    if (reservation.status !== ReservationStatus.ONGOING) {
      throw new BadRequestException('La réservation n\'est pas en cours.');
    }

    reservation.status = ReservationStatus.COMPLETED;
    await this.reservationRepository.save(reservation);

    // Remettre le véhicule en AVAILABLE (Optionnel)
    await this.vehicleRepository.update(reservation.vehicle_id, { status: 'AVAILABLE' });

    return reservation;
  }

  // Récupérer les voitures en cours de location pour une agence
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
        AND r.status = 'ONGOING'
    `;
    return this.reservationRepository.query(query, [agencyId]);
  }
   async stopReservation(id: string) {
  const reservation = await this.findOne(id);
  if (reservation.status !== ReservationStatus.ONGOING) {
    throw new BadRequestException("La réservation n'est pas en cours de suivi.");
  }
  reservation.status = ReservationStatus.CONFIRMED;
  return this.reservationRepository.save(reservation);
}

}