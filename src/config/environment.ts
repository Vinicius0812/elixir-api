const MIN_JWT_SECRET_LENGTH = 32;

function readString(config: Record<string, unknown>, key: string) {
  const value = config[key];
  return typeof value === 'string' ? value.trim() : '';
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
  return nextConfig;
}
