import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reservation, ReservationStatus } from '../reservations/entities/reservation.entity';
import { Kafka } from 'kafkajs';

@Injectable()
export class GpsService {
  private kafka = new Kafka({
    clientId: 'geocar-backend',
    brokers: ['10.130.201.91:9092'],
  });
  private producer = this.kafka.producer();

  constructor(
    @InjectRepository(Reservation)
    private reservationRepo: Repository<Reservation>,
  ) {
    this.producer.connect().catch(err => console.error('Kafka Producer Error', err));
  }

  async sendPosition(reservationId: string, lat: number, lon: number) {
    const reservation = await this.reservationRepo.findOne({
      where: { id: reservationId },
    });

    if (!reservation) throw new NotFoundException('Réservation introuvable');
    if (reservation.status !== ReservationStatus.ONGOING) {
      throw new BadRequestException("La réservation n'est pas en cours");
    }

    const message = {
      vehicle_id: reservation.vehicle_id,
      reservation_id: reservationId,
      lat,
      lon,
      timestamp: new Date().toISOString(),
    };

    await this.producer.send({
      topic: 'positions_gps',
      messages: [{ value: JSON.stringify(message) }],
    });

    return { success: true, message: 'Position envoyée à Kafka' };
  }
}