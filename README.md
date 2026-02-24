# NestJS Scaffold

Starter repository for creating new backend services with a shared NestJS stack.

## Stack

- NestJS + TypeScript (strict)
- PostgreSQL + Prisma
- JWT auth (access + refresh)
- Pino logging (`nestjs-pino`)
- Swagger / OpenAPI docs
- Jest (unit + e2e)
- Docker / Docker Compose
- GitHub Actions CI

## Quick Start

1. Install dependencies:
   ```bash
   npm ci
   ```
2. Copy env file:
   ```bash
   cp .env.example .env
   ```
3. Generate Prisma client:
   ```bash
   npm run prisma:generate
   ```
4. Run locally:
   ```bash
   npm run start:dev
   ```

## Database

- Sync schema to database:
  ```bash
  npm run prisma:migrate:deploy
  ```
- Seed data:
  ```bash
  npm run prisma:seed
  ```

## Tests

- Unit tests:
  ```bash
  npm run test
  ```
- E2E tests (self-bootstraps isolated Postgres on port `55432` by default):
  ```bash
  npm run test:e2e
  ```
- Raw E2E test runner (used in CI, expects DB already available):
  ```bash
  npm run test:e2e:raw
  ```

## Docker

- Start app + db:
  ```bash
  docker compose up --build
  ```

`POSTGRES_PORT` can be overridden in `.env` to avoid local port collisions.

## API Docs

- Swagger UI: `http://localhost:3000/api/docs`
- OpenAPI JSON: `http://localhost:3000/api/docs-json`

Configure with:
- `SWAGGER_ENABLED`
- `SWAGGER_PATH`
