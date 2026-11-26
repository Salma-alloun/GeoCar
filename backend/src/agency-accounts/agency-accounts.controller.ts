
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
} from '@nestjs/common';

import { AgencyAccountsService } from './agency-accounts.service';

import { CreateAgencyAccountDto } from './dto/create-agency-account.dto';
import { UpdateAgencyAccountDto } from './dto/update-agency-account.dto';

@Controller('agency-accounts')
export class AgencyAccountsController {
  constructor(
    private readonly agencyAccountsService: AgencyAccountsService,
  ) {}

  @Post()
  create(@Body() dto: CreateAgencyAccountDto) {
    return this.agencyAccountsService.create(dto);
  }

  @Get()
  findAll() {
    return this.agencyAccountsService.findAll();
  }

  @Get('agency/:agencyId')
  findByAgency(@Param('agencyId') agencyId: string) {
    return this.agencyAccountsService.findByAgency(agencyId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.agencyAccountsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAgencyAccountDto,
  ) {
    return this.agencyAccountsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.agencyAccountsService.remove(id);
  }
}
