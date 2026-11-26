
import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateAdminAccountDto } from './create-admin-account.dto';

export class UpdateAdminAccountDto extends PartialType(
  OmitType(CreateAdminAccountDto, ['password'] as const),
) {}
