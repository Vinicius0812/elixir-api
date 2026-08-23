import {
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AdminGuard } from '../auth/admin.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DrinkImageStorageService } from './drink-image-storage.service';
import type { UploadedImageFile } from './drink-image-storage.service';

@Controller('admin/uploads')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminUploadsController {
  constructor(private readonly imageStorage: DrinkImageStorageService) {}

  @Post('drink-image')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { files: 1, fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadDrinkImage(@UploadedFile() file?: UploadedImageFile) {
    return this.imageStorage.upload(file);
  }
}
