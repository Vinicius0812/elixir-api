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
CORS_ORIGINS="http://localhost:8081"
PORT=3000
```

Em aplicativos nativos o CORS não é utilizado; para clientes web, informe explicitamente as origens permitidas.

3. Aplique as migrations:

```bash
npx prisma migrate deploy
```

4. Promova a primeira conta administrativa depois que o usuário estiver cadastrado:

```bash
npm run admin:promote -- admin@exemplo.com
```

Se a conta ainda não existir, crie-a diretamente com uma senha temporária forte:

```bash
npm run admin:create -- admin@exemplo.com "Nome do administrador"
```

5. Inicie a API:

```bash
npm run start:dev
```

## Endpoints principais

- `GET /` retorna o health check da aplicação
- `GET /categories` lista categorias
- `POST /categories` cria categorias
- `PATCH /categories/:id` atualiza categorias
- `GET /drinks` lista drinks publicados com paginação e filtros
- `GET /drinks/:slug` retorna uma receita publicada
- `GET /ingredients` lista ingredientes usados em receitas publicadas
- `POST /recommendations` recomenda receitas para uma seleção temporária de ingredientes
- `GET /admin/drinks` lista todas as receitas para administradores
- `POST /admin/drinks` cria uma receita e seus ingredientes
- `PATCH /admin/drinks/:id` atualiza uma receita e seus ingredientes
- `DELETE /admin/drinks/:id` arquiva uma receita sem apagá-la

Filtros disponíveis em `GET /drinks`: `page`, `limit`, `search`, `category` e `alcoholic`. A resposta usa o formato `{ items, meta }`.

As rotas administrativas exigem JWT de uma conta com `role=ADMIN`. Novas receitas começam como `DRAFT`, podem ser publicadas como `PUBLISHED` e removidas do catálogo como `ARCHIVED`.

## Recomendações por ingredientes

Envie IDs retornados por `GET /ingredients`:

```json
{
  "ingredientIds": ["ingredient-id-1", "ingredient-id-2"]
}
```

`POST /recommendations` não exige autenticação e não persiste a seleção. A
resposta separa `items`, com cobertura igual ou superior a 60%, de
`nearMatches`, com até três opções abaixo desse limite. Cada item inclui o
drink, o percentual, os ingredientes encontrados e os ingredientes faltantes.

Água, gelo e açúcar são considerados automaticamente disponíveis. Os IDs
repetidos são eliminados e IDs que deixaram de existir são retornados em
`meta.ignoredIngredientIds`.

## Papel da API

- Persistir categorias, drinks, ingredientes e favoritos
- Expor um catálogo pronto para o app mobile consumir
- Validar payloads de entrada
- Permitir integração com Expo por meio de CORS habilitado

## Validação local

```bash
npm run build
npm test -- --runInBand
npm run test:e2e -- --runInBand
```
