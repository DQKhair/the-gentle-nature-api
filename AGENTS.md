# AGENTS.md

NestJS 12 API for the Tiệm Mộc Lành storefront (`../the-gentle-nature-web`). Read `README.md` for the endpoints, commands and environment.

## NestJS

This NestJS version is likely newer than what you know. https://docs.nestjs.com/llms.txt indexes the documentation, one markdown page per chapter. The official agent skills are in `.agents/skills/` (structure, auth, data, testing, production).

- The project is ESM: relative imports end in `.js`, there is no `__dirname` (use `import.meta.dirname`), tests use Vitest (`vi.fn()`).
- Never `import type` a class that is injected: dependency injection reads the constructor's parameter types at run time.
- Run through the Nest CLI or `tsc`, not `tsx` (no decorator metadata).

## Conventions in this project

- One folder per feature (`products/`, `chat/`, `consult/`, `auth/`, `media/`): module, controller (HTTP only), service (rules), entity, Zod schemas (`*.schemas.ts`, validated with `@Body({ schema })`), mapper (`*.mapper.ts`). Never return an entity: map it.
- Every route needs an admin token unless it is marked `@Public()`. Admin routes live under `admin/...`.
- Schema changes go through migrations: change the entity, `npm run migration:generate -- src/database/migrations/Name`, add the class to `MIGRATIONS` in `database/typeorm-options.ts`. Never `synchronize`.
- Configuration comes from `config/env.schema.ts` through `ConfigService<Env, true>`, never `process.env` in services. Add new variables there and to `.env.example`.
- Updates use `repository.update()` and check `affected`; unique violations become 409 (`isUniqueViolation`).
- Messages shown to shop visitors and the admin are Vietnamese with correct diacritics; code, comments and logs are English.
- Content rules (no invented facts, no medical claims) are in the web repository's `.kiro/steering/product.md`.

## Before reporting work as done

`npm run lint`, `npm run typecheck`, `npm test`, and `npm run test:e2e` (needs `docker compose up -d db`). For endpoint changes, also run the app and call the routes, including a bad body, a missing record and a call without a token.
