# ReColhe

[Português](README.md) · **English**

**Before it becomes waste, it becomes food on someone's table.** ReColhe connects surplus from street markets, shops and producers with nearby NGOs, food banks and community kitchens, and measures the environmental and social impact of each donation. Academic project. The interface is in Portuguese.

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini_API-8E75B2?logo=googlegemini&logoColor=white)

![ReColhe home page, with the forecast and route screens on a phone](docs/telas.webp)

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Data model](#data-model)
- [API](#api)
- [Implementation decisions](#implementation-decisions)
- [Security](#security)

## Features

- Surplus registration, with type, quantity and pickup deadline
- Invitations to nearby institutions, queued and with a confirmation deadline
- Surplus forecasting with AI
- Impact report in PDF or CSV: CO₂, virtual water, farmland and meals
- Pickup route on a map, with ordered stops and a Google Maps link
- Location picked on the map or from the device
- Mobile-first interface
- Email notifications, with preferences by event type
- Admin panel with users, logs, errors, performance and webhooks

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) and React 19 |
| Language | TypeScript |
| Styles | Tailwind CSS 4 |
| Database | PostgreSQL with Prisma 7 |
| Authentication | NextAuth v5 and bcrypt |
| Validation | Zod |
| AI | Google Gemini |
| Maps and routes | Leaflet, OpenStreetMap and OpenRouteService |
| Email | Resend |
| Tests | Vitest, against a real PostgreSQL |
| Hosting | Vercel, with scheduled jobs |

## How it works

1. The establishment registers the surplus.
2. The system looks for institutions within the set radius, first in a straight line (Haversine) and then by real route.
3. Up to three institutions are invited at the same time, and the others wait in the queue.
4. Each invitation is valid for 2 hours. If it expires or is cancelled, the next in line is called.
5. After pickup, the system calculates the impact of the donation.

The queue order uses a draw weighted by proximity (Efraimidis-Spirakis algorithm). Those nearby have a better chance, but the same institution isn't always first.

## Getting started

```bash
git clone https://github.com/maria-brito15/recolhe.git
cd recolhe
```

You need Node.js 22+ and PostgreSQL.

```bash
npm install
cp .env.example .env
npm run prisma:deploy
npm run db:seed          # optional: demo data
npm run dev              # http://localhost:3000
```

The seed creates demo accounts with the password `recolhe123`: `feira@recolhe.com`, `mercado@recolhe.com` and `produtor@recolhe.com` donate; `ong@recolhe.com`, `banco@recolhe.com` and `cozinha@recolhe.com` receive; `admin@recolhe.com` is the administrator. It deletes existing surplus records and refuses to run in production.

### With Docker

```bash
cp .env.example .env     # fill in NEXTAUTH_SECRET
docker compose up --build
docker compose run --rm migrate npm run db:seed   # optional
```

### Tests

The tests wipe the database they use. As a safeguard, they only accept a local database whose name ends in `_test`.

```bash
docker run -d --name recolhe-teste -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=recolhe_test -p 55432:5432 postgres:16-alpine
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:55432/recolhe_test npm test
```

### Environment variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | Session secret and application address |
| `NEXT_PUBLIC_APP_URL` | Public address, used in the sharing image |
| `MATCH_RAIO_KM_PADRAO` | Search radius, in km |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | AI, optional |
| `OPENROUTESERVICE_API_KEY` | Real routes, optional |
| `NEXT_PUBLIC_OSM_TILE_URL` | Map tile server |
| `CRON_SECRET` | Protects the scheduled jobs |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email delivery, optional |

Without the AI and route keys, the system uses its own calculations instead.

### Scripts

| Command | What it does |
|---|---|
| `npm run build` | Creates the production build |
| `npm start` | Starts the production build |
| `npm run lint` | Runs ESLint |
| `npm run typecheck` | Checks types |
| `npm test` | Runs the tests |
| `npm run prisma:deploy` | Applies migrations in production |
| `npm run prisma:studio` | Opens Prisma Studio |

## Project structure

```
src/
├── app/            # pages, admin panel and API routes
├── components/     # interface components
├── services/       # business rules by topic
├── lib/            # AI, cache, maps, email, validation and security
└── types/          # shared types
prisma/
├── schema.prisma   # data model
├── migrations/
└── seed.ts         # demo data
```

## Data model

| Entity | Role |
|---|---|
| `Usuario` | Establishment, institution or administrator account |
| `Estabelecimento` | Street market, shop or producer |
| `Instituicao` | NGO, food bank or community kitchen |
| `Excedente` | Food batch: `DISPONIVEL` → `RESERVADO` → `COLETADO`, or `EXPIRADO` |
| `Match` | Invitation: `FILA` → `PENDENTE` → `CONFIRMADO` → `CONCLUIDO`, or `CANCELADO` and `EXPIRADO` |
| `WebhookSubscription`, `WebhookEntrega` | External integrations |
| `NotificacaoEmail`, `PreferenciaNotificacao` | Email notifications |
| `ErroSistema`, `MetricaRota`, `Log` | Monitoring and auditing |

## API

The full documentation is at `/docs` while the application is running.

| Topic | Routes |
|---|---|
| Authentication | `/api/auth/registrar`, `/api/auth/[...nextauth]` |
| Establishments | `/api/estabelecimentos`, `/api/estabelecimentos/:id` |
| Institutions | `/api/instituicoes`, `/api/instituicoes/:id`, `/api/instituicoes/:id/rota` |
| Surplus | `/api/excedentes`, `/api/excedentes/:id` |
| Invitations | `/api/match`, `/api/match/:id`, `/api/match/expirar` |
| Forecasting | `/api/previsao` |
| Report | `/api/relatorios/ods` |
| Public metrics | `/api/metrics` |
| Notifications | `/api/usuario/preferencia-notificacao`, `/api/notificacoes/reentregar` |
| Webhooks | `/api/admin/webhooks`, `/api/webhooks/reentregar` |

Admin routes require the `ADMIN` role. Scheduled jobs require the `Authorization: Bearer <CRON_SECRET>` header.

## Implementation decisions

- **Thin routes.** Routes validate input and permissions. The rules live in `services/`.
- **Optional external services.** If the AI or the routing service fails, a built-in calculation takes over.
- **In-memory cache.** Reduces database queries without requiring a service such as Redis.
- **Built-in monitoring.** Errors are grouped, and each route's performance is measured hourly in the database itself.

## Security

- Passwords hashed with bcrypt and JWT sessions
- Role-based permissions on every sensitive route
- HMAC-signed webhooks, with retries on failure
- Webhooks to internal addresses blocked (SSRF protection), with DNS checked again on every delivery
- Constant-time secret comparison
- Audit log of important actions

---

Developed by [Maria Brito](https://mariabdev.netlify.app/)
