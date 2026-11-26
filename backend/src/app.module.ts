import { Module, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { UsersModule } from './users/users.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { AgenciesModule } from './agencies/agencies.module';
import { ReservationsModule } from './reservations/reservations.module';
import { GpsHistoryModule } from './gps-history/gps-history.module';
import { AgencyAccountsModule } from './agency-accounts/agency-accounts.module';
import { AdminAccountsModule } from './admin-accounts/admin-accounts.module';
import { AuthMiddleware } from './common/auth.middleware'; 
import { ScheduleModule } from '@nestjs/schedule';
import { GpsModule } from './gps/gps.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),

    UsersModule,
    VehiclesModule,
    AgenciesModule,
    ReservationsModule,
    GpsHistoryModule,
    AgencyAccountsModule,
    AdminAccountsModule,
    GpsModule, 
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AuthMiddleware)
      .exclude(
        { path: 'users/login', method: RequestMethod.POST },
        { path: 'users/register', method: RequestMethod.POST },
      )
      .forRoutes('*'); 
  }
}