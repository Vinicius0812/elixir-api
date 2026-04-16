import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      name: 'elixir-api',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
