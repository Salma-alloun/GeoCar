import {
  Injectable,
  NotFoundException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { User } from './entities/user.entity';
import { AdminAccount } from '../admin-accounts/entities/admin-account.entity';
import { AgencyAccount } from '../agency-accounts/entities/agency-account.entity'; // <-- AJOUT
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

type SafeUser = Omit<User, 'password_hash'>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(AdminAccount)
    private readonly adminRepository: Repository<AdminAccount>,
    @InjectRepository(AgencyAccount) // <-- AJOUT
    private readonly agencyAccountRepository: Repository<AgencyAccount>,
    private readonly jwtService: JwtService,
  ) {}

  private sanitizeUser(user: User): SafeUser {
    const { password_hash, ...safeUser } = user;
    return safeUser;
  }

  private handleDatabaseError(error: unknown): never {
    if (
      error instanceof QueryFailedError &&
      (error as any).driverError?.code === '23505'
    ) {
      throw new ConflictException('Cette adresse email existe déjà.');
    }
    throw error;
  }

  async create(createUserDto: CreateUserDto): Promise<SafeUser> {
    try {
      const existingUser = await this.userRepository.findOne({
        where: { email: createUserDto.email },
      });

      if (existingUser) {
        throw new ConflictException('Cette adresse email existe déjà.');
      }

      const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

      const user = this.userRepository.create({
        full_name: createUserDto.full_name,
        email: createUserDto.email,
        password_hash: hashedPassword,
        phone: createUserDto.phone ?? null,
      });

      const savedUser = await this.userRepository.save(user);
      return this.sanitizeUser(savedUser);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async login(email: string, password: string) {
    if (!email || !password) {
      throw new UnauthorizedException('Email et mot de passe requis.');
    }

    // 1. Chercher dans les CLIENTS (users)
    let account: any = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password_hash')
      .where('user.email = :email', { email })
      .getOne();

    let role = 'CLIENT';

    // 2. Si pas trouvé, chercher dans les ADMINS
    if (!account) {
      account = await this.adminRepository
        .createQueryBuilder('admin')
        .addSelect('admin.password_hash')
        .where('admin.email = :email', { email })
        .getOne();
      role = 'ADMIN';
    }

    // 3. Si pas trouvé, chercher dans les AGENCY_ACCOUNTS (Manager/Agent)  <-- AJOUT
    if (!account) {
      account = await this.agencyAccountRepository
        .createQueryBuilder('agency')
        .addSelect('agency.password_hash')
        .where('agency.email = :email', { email })
        .getOne();

      if (account) {
        role = account.role; // 'MANAGER' ou 'AGENT'
      }
    }

    if (!account) {
      throw new UnauthorizedException('Email ou mot de passe incorrect.');
    }

    if (!account.password_hash) {
      throw new UnauthorizedException('Ce compte n\'a pas de mot de passe configuré.');
    }

    const isPasswordValid = await bcrypt.compare(password, account.password_hash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email ou mot de passe incorrect.');
    }

    // On ajoute agency_id dans le token pour le manager
    const payload = { 
      sub: account.id, 
      email: account.email, 
      role: role,
      agency_id: account.agency_id || null, // <-- Utile pour le Manager
    };
    
    const token = this.jwtService.sign(payload);

    const { password_hash, ...safeAccount } = account;
    return { token, user: safeAccount, role };
  }

  async findAll(): Promise<SafeUser[]> {
    const users = await this.userRepository.find();
    return users.map((user) => this.sanitizeUser(user));
  }

  async findOne(id: string): Promise<SafeUser> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Utilisateur avec ID ${id} introuvable.`);
    }
    return this.sanitizeUser(user);
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<SafeUser> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Utilisateur avec ID ${id} introuvable.`);
    }

    if (updateUserDto.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: updateUserDto.email },
      });
      if (existingUser && existingUser.id !== id) {
        throw new ConflictException('Cette adresse email existe déjà.');
      }
    }

    try {
      Object.assign(user, updateUserDto);
      const updatedUser = await this.userRepository.save(user);
      return this.sanitizeUser(updatedUser);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async remove(id: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Utilisateur avec ID ${id} introuvable.`);
    }
    await this.userRepository.remove(user);
    return { message: 'Utilisateur supprimé avec succès.' };
  }
}