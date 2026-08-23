# Elixir API

API NestJS, Prisma e PostgreSQL que sustenta catálogo, autenticação, recomendações, bancada, grupos e histórico do Elixir.

## Configuração

```bash
npm ci
Copy-Item .env.example .env
```

Variáveis principais:

```env
DATABASE_URL="postgresql://usuario:senha@host:5432/elixir"
DIRECT_URL="postgresql://usuario:senha@host:5432/elixir"
JWT_SECRET="segredo-aleatorio-com-32-ou-mais-caracteres"
JWT_EXPIRES_IN="15m"
REFRESH_TOKEN_TTL_DAYS=30
APP_PUBLIC_URL="elixir://app"
EMAIL_DELIVERY_MODE="log"
CORS_ORIGINS="http://localhost:8081"
ENABLE_API_DOCS=true
PORT=3000
SUPABASE_URL="https://seu-projeto.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="sua-chave-service-role"
SUPABASE_STORAGE_BUCKET="drink-images"
```

Em produção:

- use `EMAIL_DELIVERY_MODE=resend`, `RESEND_API_KEY` e `EMAIL_FROM`;
- configure `METRICS_TOKEN` com 32+ caracteres;
- mantenha `ENABLE_API_DOCS=false`, salvo necessidade operacional;
- use conexões TLS e segredos gerados por CSPRNG.

## Banco e catálogo

```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

O seed é idempotente. Atualmente publica 21 drinks em 8 categorias, 51 ingredientes canônicos, 25 aliases e 12 relações de substituição. Executá-lo novamente atualiza os registros sem duplicá-los.

## Executar e validar

```bash
npm run start:dev
npm run lint
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run build
npm audit --omit=dev --audit-level=high
```

## Endpoints principais

- `GET /drinks`, `GET /drinks/:slug`, `GET /categories`
- `POST /admin/uploads/drink-image` para upload autenticado de JPEG, PNG ou WebP (até 5 MB)
- `GET /ingredients`, `POST /recommendations`
- `POST /auth/register`, `/login`, `/refresh`, `/logout`
- `POST /auth/email/request-verification`, `/email/verify`
- `POST /auth/password/forgot`, `/password/reset`
- `GET|PUT /pantry`
- `GET|POST|PATCH|DELETE /shopping-list`
- `GET|POST /groups`, `POST /groups/join` — eventos com data, local, convidados e observações
- `GET /groups/:id/recommendations`
- `GET|POST|PATCH /preparations`
- `GET|POST|PATCH|DELETE /favorites`
- `/admin/*` para contas `ADMIN`

Com `ENABLE_API_DOCS=true`, a especificação fica em `/docs` e `/docs/openapi.json`.

## Operação

- `GET /health/live`: processo disponível;
- `GET /health/ready`: conexão com PostgreSQL disponível;
- `GET /metrics`: métricas Prometheus; envie `x-metrics-token` quando configurado;
- todas as respostas recebem `x-request-id` e cada requisição gera log JSON estruturado.

## Segurança

- senhas usam scrypt com salt individual;
- refresh tokens e tokens de conta são opacos e armazenados somente como SHA-256;
- refresh tokens são rotacionados e revogados no logout ou troca de senha;
- respostas de recuperação/verificação evitam enumeração de contas;
- rotas sensíveis têm rate limit, validação com whitelist e autorização por usuário/grupo;
- Helmet, limite de body e CORS explícito são aplicados globalmente;
- métricas podem exigir segredo e documentação fica desabilitada por padrão em produção.

Consulte [SECURITY.md](SECURITY.md) antes de publicar mudanças de autenticação ou infraestrutura.
