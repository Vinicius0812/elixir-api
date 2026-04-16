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
PORT=3000
```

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
