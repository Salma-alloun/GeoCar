import { Controller, Get } from '@nestjs/common';
import { AdminAccountsService } from './admin-accounts.service';

@Controller('admin')
export class AdminAccountsController {
  constructor(private readonly adminAccountsService: AdminAccountsService) {}

  @Get('stats')
  getStats() {
    return this.adminAccountsService.getStats();
  }
}