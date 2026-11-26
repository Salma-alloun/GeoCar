
import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsOptional,
  IsEnum,
  MaxLength,
  MinLength,
  IsNumberString,
} from 'class-validator';

export enum AgencyAccountRole {
  MANAGER = 'MANAGER',
  AGENT = 'AGENT',
  ADMIN_AGENCY = 'ADMIN_AGENCY',
}

export class CreateAgencyAccountDto {
  @IsNumberString()
  @IsNotEmpty()
  agency_id: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  full_name: string;

  @IsEmail()
  @IsNotEmpty()
  @MaxLength(150)
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;

  @IsOptional()
  @IsEnum(AgencyAccountRole)
  role?: AgencyAccountRole;
}
