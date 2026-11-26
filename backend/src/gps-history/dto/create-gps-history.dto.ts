import {
  IsNotEmpty,
  IsString,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsDateString,
} from 'class-validator';

export class CreateGpsHistoryDto {
  @IsString()
  @IsNotEmpty()
  vehicle_id: string;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsOptional()
  @IsDateString()
  recorded_at?: string;
}