import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';

import { User } from './entities/user.entity';
import { AdminAccount } from '../admin-accounts/entities/admin-account.entity';
import { AgencyAccount } from '../agency-accounts/entities/agency-account.entity'; // <-- AJOUT
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, AdminAccount, AgencyAccount]), // <-- AJOUT
    JwtModule.register({
      secret: 'GEOCAR_SECRET_KEY_2026',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService, JwtModule],
})
export class UsersModule {}