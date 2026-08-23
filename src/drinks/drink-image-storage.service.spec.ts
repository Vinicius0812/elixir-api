import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';
import { DrinkImageStorageService } from './drink-image-storage.service';

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(),
}));

describe('DrinkImageStorageService', () => {
  const upload = jest.fn();
  const getPublicUrl = jest.fn();
  const from = jest.fn(() => ({ upload, getPublicUrl }));
  const getBucket = jest.fn();
  const createBucket = jest.fn();
  const supabase = {
    storage: { createBucket, from, getBucket },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (createClient as jest.Mock).mockReturnValue(supabase);
    getBucket.mockResolvedValue({
      data: { id: 'drink-images', public: true },
      error: null,
    });
    upload.mockResolvedValue({ data: { path: 'image.jpg' }, error: null });
    getPublicUrl.mockReturnValue({
      data: {
        publicUrl:
          'https://project.supabase.co/storage/v1/object/public/drink-images/image.jpg',
      },
    });
  });

  function createService(overrides: Record<string, string> = {}) {
    const values: Record<string, string> = {
      SUPABASE_URL: 'https://project.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
      SUPABASE_STORAGE_BUCKET: 'drink-images',
      ...overrides,
    };
    const config = {
      get: jest.fn((key: string) => values[key]),
    } as unknown as ConfigService;
    return new DrinkImageStorageService(config);
  }

  it('uploads a validated image to a public bucket', async () => {
    const service = createService();
    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0x00]);

    const result = await service.upload({
      buffer,
      mimetype: 'image/jpeg',
      originalname: 'drink.jpg',
      size: buffer.length,
    });

    expect(getBucket).toHaveBeenCalledWith('drink-images');
    expect(upload).toHaveBeenCalledWith(
      expect.stringMatching(/^drinks\/\d{4}\/\d{2}\/.+\.jpg$/),
      buffer,
      {
        cacheControl: '31536000',
        contentType: 'image/jpeg',
        upsert: false,
      },
    );
    expect(result.url).toContain('/drink-images/image.jpg');
  });

  it('rejects content that is not a supported image', async () => {
    const service = createService();

    await expect(
      service.upload({
        buffer: Buffer.from('not-an-image'),
        mimetype: 'image/jpeg',
        originalname: 'fake.jpg',
        size: 12,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(upload).not.toHaveBeenCalled();
  });

  it('reports missing server-side Supabase configuration', async () => {
    const service = createService({
      SUPABASE_URL: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
    });
    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0x00]);

    await expect(
      service.upload({
        buffer,
        mimetype: 'image/jpeg',
        originalname: 'drink.jpg',
        size: buffer.length,
      }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
