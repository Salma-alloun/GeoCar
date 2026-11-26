
import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateAgencyAccountDto } from './create-agency-account.dto';

export class UpdateAgencyAccountDto extends PartialType(
  OmitType(CreateAgencyAccountDto, [
    'password',
    'agency_id',
  ] as const),
) {}
