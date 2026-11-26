import { IsString, IsNotEmpty, IsOptional, IsEmail, MaxLength, MinLength, IsObject } from 'class-validator';

export class CreateAgencyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsString()
  @IsNotEmpty()
  address: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string;

  // On accepte un objet GeoJSON
  @IsOptional()
  @IsObject()
  location?: {
    type: string;
    coordinates: number[];
  };

  // --- Infos du Manager ---
  @IsString()
  @IsNotEmpty()
  manager_full_name: string;

  @IsEmail()
  @IsNotEmpty()
  manager_email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  manager_password: string;
}