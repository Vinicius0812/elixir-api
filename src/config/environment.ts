const MIN_JWT_SECRET_LENGTH = 32;

function readString(config: Record<string, unknown>, key: string) {
  const value = config[key];
  return typeof value === 'string' ? value.trim() : '';
}

function readBoolean(value: unknown, fallback: boolean) {
  if (value === true || value === 'true') {
    return true;
  }
  if (value === false || value === 'false') {
    return false;
  }
  return fallback;
}

export function validateEnvironment(config: Record<string, unknown>) {
  const nextConfig = { ...config };
  const nodeEnv = readString(config, 'NODE_ENV') || 'development';

  nextConfig.NODE_ENV = nodeEnv;

  if (nodeEnv === 'test' && !readString(config, 'JWT_SECRET')) {
    nextConfig.JWT_SECRET = 'elixir-test-only-secret-never-use-in-production';
  }

  if (!readString(nextConfig, 'DATABASE_URL')) {
    throw new Error('DATABASE_URL is required');
  }

  const jwtSecret = readString(nextConfig, 'JWT_SECRET');
  if (jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must contain at least ${MIN_JWT_SECRET_LENGTH} characters`,
    );
  }

  const port = Number(config.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port');
  }

  nextConfig.PORT = port;

  const refreshTokenTtlDays = Number(config.REFRESH_TOKEN_TTL_DAYS ?? 30);
  if (
    !Number.isInteger(refreshTokenTtlDays) ||
    refreshTokenTtlDays < 1 ||
    refreshTokenTtlDays > 365
  ) {
    throw new Error('REFRESH_TOKEN_TTL_DAYS must be between 1 and 365');
  }
  nextConfig.REFRESH_TOKEN_TTL_DAYS = refreshTokenTtlDays;

  const emailDeliveryMode = readString(config, 'EMAIL_DELIVERY_MODE') || 'log';
  if (!['log', 'resend'].includes(emailDeliveryMode)) {
    throw new Error('EMAIL_DELIVERY_MODE must be log or resend');
  }
  if (nodeEnv === 'production' && emailDeliveryMode !== 'resend') {
    throw new Error('Production requires EMAIL_DELIVERY_MODE=resend');
  }
  if (
    emailDeliveryMode === 'resend' &&
    (!readString(config, 'RESEND_API_KEY') || !readString(config, 'EMAIL_FROM'))
  ) {
    throw new Error('RESEND_API_KEY and EMAIL_FROM are required for Resend');
  }
  nextConfig.EMAIL_DELIVERY_MODE = emailDeliveryMode;
  nextConfig.ENABLE_API_DOCS = readBoolean(
    config.ENABLE_API_DOCS,
    nodeEnv !== 'production',
  );

  const metricsToken = readString(config, 'METRICS_TOKEN');
  if (metricsToken && metricsToken.length < 32) {
    throw new Error('METRICS_TOKEN must contain at least 32 characters');
  }
  if (nodeEnv === 'production' && !metricsToken) {
    throw new Error('Production requires METRICS_TOKEN');
  }
  nextConfig.METRICS_TOKEN = metricsToken;

  const supabaseUrl = readString(config, 'SUPABASE_URL');
  const supabaseServiceRoleKey = readString(
    config,
    'SUPABASE_SERVICE_ROLE_KEY',
  );
  if (Boolean(supabaseUrl) !== Boolean(supabaseServiceRoleKey)) {
    throw new Error(
      'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured together',
    );
  }
  if (
    supabaseUrl &&
    !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl)
  ) {
    throw new Error('SUPABASE_URL must be a valid Supabase project URL');
  }
  nextConfig.SUPABASE_URL = supabaseUrl;
  nextConfig.SUPABASE_SERVICE_ROLE_KEY = supabaseServiceRoleKey;
  nextConfig.SUPABASE_STORAGE_BUCKET =
    readString(config, 'SUPABASE_STORAGE_BUCKET') || 'drink-images';
  return nextConfig;
}
