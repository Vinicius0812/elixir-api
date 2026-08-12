import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PreparationsController } from './preparations.controller';
import { PreparationsService } from './preparations.service';

@Module({
  imports: [AuthModule],
  controllers: [PreparationsController],
  providers: [PreparationsService],
})
export class PreparationsModule {}
