# Elixir API

API do projeto Elixir construída com NestJS e Prisma para sustentar o catálogo de coquetelaria.

## Stack

- NestJS 11
- Prisma + PostgreSQL
- ValidationPipe com class-validator

## Como rodar

1. Instale as dependências:

```bash
npm install
```

2. Configure o arquivo `.env`:

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/elixir"
DIRECT_URL="postgresql://usuario:senha@localhost:5432/elixir"
JWT_SECRET="gere-um-segredo-aleatorio-com-pelo-menos-32-caracteres"
JWT_EXPIRES_IN="1h"
ADMIN_EMAILS="admin@exemplo.com"
CORS_ORIGINS="http://localhost:8081"
PORT=3000
```

`ADMIN_EMAILS` aceita uma lista separada por vírgulas. Somente essas contas podem criar ou alterar categorias. Em aplicativos nativos o CORS não é utilizado; para clientes web, informe explicitamente as origens permitidas.

3. Aplique as migrations:

```bash
npx prisma migrate deploy
```

4. Inicie a API:

```bash
npm run start:dev
```

## Endpoints principais

- `GET /` retorna o health check da aplicação
- `GET /categories` lista categorias
- `POST /categories` cria categorias
- `PATCH /categories/:id` atualiza categorias
- `GET /drinks` lista drinks publicados com categoria e ingredientes

## Papel da API

- Persistir categorias, drinks, ingredientes e favoritos
- Expor um catálogo pronto para o app mobile consumir
- Validar payloads de entrada
- Permitir integração com Expo por meio de CORS habilitado

## Validação local

```bash
npm run build
npm test -- --runInBand
```
