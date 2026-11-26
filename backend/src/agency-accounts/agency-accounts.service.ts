
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { AgencyAccount } from './entities/agency-account.entity';
import { Agency } from '../agencies/entities/agency.entity';

import { CreateAgencyAccountDto } from './dto/create-agency-account.dto';
import { UpdateAgencyAccountDto } from './dto/update-agency-account.dto';

type SafeAgencyAccount = Omit<AgencyAccount, 'password_hash'>;

@Injectable()
export class AgencyAccountsService {
  constructor(
    @InjectRepository(AgencyAccount)
    private readonly accountRepository: Repository<AgencyAccount>,

    @InjectRepository(Agency)
    private readonly agencyRepository: Repository<Agency>,
  ) {}

  private sanitizeAccount(
    account: AgencyAccount,
  ): SafeAgencyAccount {
    const { password_hash, ...safeAccount } = account;
    return safeAccount;
  }

  private handleDatabaseError(error: unknown): never {
    if (
      error instanceof QueryFailedError &&
      (error as any).driverError?.code === '23505'
    ) {
      throw new ConflictException(
        'Cette adresse email existe déjà.',
      );
    }

    throw error;
  }

  async create(
    dto: CreateAgencyAccountDto,
  ): Promise<SafeAgencyAccount> {
    try {
      const agency = await this.agencyRepository.findOne({
        where: { id: dto.agency_id },
      });

      if (!agency) {
        throw new NotFoundException(
          `Agence ${dto.agency_id} introuvable.`,
        );
      }

      const existingAccount = await this.accountRepository.findOne({
        where: { email: dto.email },
      });

      if (existingAccount) {
        throw new ConflictException(
          'Cette adresse email existe déjà.',
        );
      }

      const hashedPassword = await bcrypt.hash(dto.password, 10);

      const account = this.accountRepository.create({
        agency_id: dto.agency_id,
        full_name: dto.full_name,
        email: dto.email,
        password_hash: hashedPassword,
        role: dto.role ?? 'AGENT',
      });

      const savedAccount = await this.accountRepository.save(account);

      return this.sanitizeAccount(savedAccount);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async findAll(): Promise<SafeAgencyAccount[]> {
    const accounts = await this.accountRepository.find();

    return accounts.map((account) =>
      this.sanitizeAccount(account),
    );
  }

  async findOne(id: string): Promise<SafeAgencyAccount> {
    const account = await this.accountRepository.findOne({
      where: { id },
    });

    if (!account) {
      throw new NotFoundException(
        `Compte agence ${id} introuvable.`,
      );
    }

    return this.sanitizeAccount(account);
  }

  async findByAgency(
    agencyId: string,
  ): Promise<SafeAgencyAccount[]> {
    const agency = await this.agencyRepository.findOne({
      where: { id: agencyId },
    });

    if (!agency) {
      throw new NotFoundException(
        `Agence ${agencyId} introuvable.`,
      );
    }

    const accounts = await this.accountRepository.find({
      where: { agency_id: agencyId },
    });

    return accounts.map((account) =>
      this.sanitizeAccount(account),
    );
  }

  async update(
    id: string,
    dto: UpdateAgencyAccountDto,
  ): Promise<SafeAgencyAccount> {
    const account = await this.accountRepository.findOne({
      where: { id },
    });

    if (!account) {
      throw new NotFoundException(
        `Compte agence ${id} introuvable.`,
      );
    }

    if (dto.email) {
      const existingAccount = await this.accountRepository.findOne({
        where: { email: dto.email },
      });

      if (existingAccount && existingAccount.id !== id) {
        throw new ConflictException(
          'Cette adresse email existe déjà.',
        );
      }
    }

    try {
      Object.assign(account, dto);

      const updatedAccount =
        await this.accountRepository.save(account);

      return this.sanitizeAccount(updatedAccount);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async remove(id: string): Promise<{ message: string }> {
    const account = await this.accountRepository.findOne({
      where: { id },
    });

    if (!account) {
      throw new NotFoundException(
        `Compte agence ${id} introuvable.`,
      );
    }

    await this.accountRepository.remove(account);

    return {
      message: 'Compte agence supprimé avec succès.',
    };
  }
}
