import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const DEFAULT_BUCKET = 'drink-images';
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type UploadedImageFile = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

type SupportedImage = {
  extension: 'jpg' | 'png' | 'webp';
  mimeType: (typeof ALLOWED_MIME_TYPES)[number];
};

function detectImageType(buffer: Buffer): SupportedImage | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { extension: 'jpg', mimeType: 'image/jpeg' };
  }

  if (
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { extension: 'png', mimeType: 'image/png' };
  }

  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { extension: 'webp', mimeType: 'image/webp' };
  }

  return null;
}

@Injectable()
export class DrinkImageStorageService {
  private client: SupabaseClient | null = null;
  private bucketReady = false;

  constructor(private readonly configService: ConfigService) {}

  async upload(file?: UploadedImageFile) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Selecione uma imagem para enviar');
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new BadRequestException('A imagem deve ter no máximo 5 MB');
    }

    const detectedType = detectImageType(file.buffer);
    if (!detectedType || !ALLOWED_MIME_TYPES.includes(detectedType.mimeType)) {
      throw new BadRequestException(
        'Formato não suportado. Use uma imagem JPEG, PNG ou WebP',
      );
    }

    const client = this.getClient();
    const bucket =
      this.configService.get<string>('SUPABASE_STORAGE_BUCKET')?.trim() ||
      DEFAULT_BUCKET;
    await this.ensureBucket(client, bucket);

    const now = new Date();
    const path = `drinks/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${randomUUID()}.${detectedType.extension}`;
    const { error } = await client.storage
      .from(bucket)
      .upload(path, file.buffer, {
        cacheControl: '31536000',
        contentType: detectedType.mimeType,
        upsert: false,
      });

    if (error) {
      throw new BadGatewayException(
        'O Supabase não conseguiu armazenar a imagem. Tente novamente.',
      );
    }

    const { data } = client.storage.from(bucket).getPublicUrl(path);
    return {
      bucket,
      path,
      url: data.publicUrl,
    };
  }

  private getClient() {
    if (this.client) {
      return this.client;
    }

    const url = this.configService.get<string>('SUPABASE_URL')?.trim();
    const serviceRoleKey = this.configService
      .get<string>('SUPABASE_SERVICE_ROLE_KEY')
      ?.trim();

    if (!url || !serviceRoleKey) {
      throw new ServiceUnavailableException(
        'O upload ainda não está configurado no servidor',
      );
    }

    this.client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return this.client;
  }

  private async ensureBucket(client: SupabaseClient, bucket: string) {
    if (this.bucketReady) {
      return;
    }

    const { data, error } = await client.storage.getBucket(bucket);
    if (!error && data) {
      if (!data.public) {
        throw new ServiceUnavailableException(
          `O bucket ${bucket} precisa ser público para servir imagens do catálogo`,
        );
      }
      this.bucketReady = true;
      return;
    }

    const { error: createError } = await client.storage.createBucket(bucket, {
      allowedMimeTypes: [...ALLOWED_MIME_TYPES],
      fileSizeLimit: MAX_IMAGE_SIZE_BYTES,
      public: true,
    });

    if (createError) {
      throw new ServiceUnavailableException(
        'Não foi possível preparar o armazenamento de imagens',
      );
    }
    this.bucketReady = true;
  }
}
