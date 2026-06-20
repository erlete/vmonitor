# VMonitor

OSV-based dependency vulnerability monitoring for your GitHub repositories. A
multi-ecosystem software composition analysis (SCA) engine with a dashboard.

## Layout

- **backend/**: NestJS 11 + Fastify, TypeORM + Postgres, BullMQ. OSV-based
  vulnerability pipeline (see
  [backend/src/vulnerability](backend/src/vulnerability/README.md)).
- **frontend/**: Next.js 16 (App Router) + React 19 + HeroUI dashboard.

## Getting started

```bash
cp .env.example .env   # fill in the required vars (see the comments)
docker compose -f compose.yml -f compose.dev.yml up -d --build
```

- Frontend: http://localhost:3060
- Backend: http://localhost:3050 (OpenAPI at `/docs`)
- Add `--profile monitor` for RedisInsight / Bull Board.

## Quality

`npm run qa` runs the gates: Prettier (`qa:format`), knip dead-code
(`qa:usage`), and TypeScript (`qa:compile`).

## License

Licensed under the [Apache License 2.0](LICENSE).
