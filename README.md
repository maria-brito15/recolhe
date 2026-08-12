# 🥗 ReColhe

**Antes de virar lixo, vira comida na mesa de alguém.**

A ReColhe é uma plataforma preditiva que conecta excedentes de alimentos — de feiras, mercados e produtores — a ONGs, bancos de alimentos e cozinhas solidárias, priorizando quem está mais perto, na hora certa. Além de reduzir o desperdício, a plataforma mede o impacto ambiental e social gerado por cada doação.

> Projeto acadêmico construído com Next.js 16 (App Router), Prisma 7 + PostgreSQL e IA generativa (Gemini) para previsão de excedente e estimativa de impacto ambiental.

---

## 📑 Sumário

- [Visão geral](#-visão-geral)
- [Como funciona](#-como-funciona)
- [Stack técnica](#-stack-técnica)
- [Arquitetura](#-arquitetura)
- [Modelo de dados](#-modelo-de-dados)
- [Estrutura de pastas](#-estrutura-de-pastas)
- [Endpoints da API](#-endpoints-da-api)
- [Como rodar o projeto](#-como-rodar-o-projeto)
- [Variáveis de ambiente](#-variáveis-de-ambiente)
- [Scripts disponíveis](#-scripts-disponíveis)
- [Segurança](#-segurança)
- [Observabilidade](#-observabilidade)
- [Roadmap](#-roadmap)

---

## 🌱 Visão geral

Todos os dias, feiras, mercados e produtores descartam alimentos que ainda poderiam alimentar pessoas — enquanto ONGs, bancos de alimentos e cozinhas solidárias precisam desse insumo para funcionar. O problema não é falta de comida, é falta de **conexão em tempo hábil**.

A ReColhe resolve isso com três peças centrais:

1. **Cadastro de excedentes** — o estabelecimento registra o que sobrou (tipo de alimento, quantidade em kg, prazo de retirada).
2. **Motor de matching geoespacial** — instituições próximas e com capacidade disponível são convidadas a retirar, em uma fila com prazo de confirmação.
3. **Relatório de impacto (ODS)** — cada doação concluída gera métricas de CO₂ evitado, água virtual poupada, área agrícola preservada e refeições possíveis, mapeadas aos Objetivos de Desenvolvimento Sustentável da ONU.

## 🔄 Como funciona

```
Estabelecimento          Motor de Matching              Instituição
   cadastra    ─────▶   busca candidatos no raio   ─────▶  recebe convite
  o excedente            (Haversine + rota real)          (fila com prazo)
                                  │
                                  ▼
                      sorteio ponderado por proximidade
                        (mais perto = maior chance,
                         não é sempre o 1º da fila)
                                  │
                                  ▼
                    instituição confirma ──▶ coleta ──▶ métricas de impacto
                                  │                          geradas por IA
                                  ▼
                  se expira ou é cancelado, promove
                  automaticamente a próxima da fila
```

**Destaques do fluxo:**

- Cada excedente pode gerar até **3 convites ativos simultâneos** (`PENDENTE`), com os demais candidatos organizados em **fila de espera** (`FILA`).
- Cada convite tem **prazo de 2 horas** para confirmação; expirando, a próxima instituição da fila é promovida automaticamente.
- Um **cron job** (`/api/match/expirar`, a cada 15 min) varre e expira convites vencidos.
- A ordenação da fila não é "mais perto sempre primeiro": usa um sorteio ponderado (algoritmo de Efraimidis-Spirakis) para distribuir chances entre instituições próximas, evitando que a mesma instituição monopolize sempre a primeira posição.
- A distância inicial é calculada por Haversine (rápida, para todo o conjunto de instituições); os melhores candidatos são então refinados com **distância de rota real** via OpenRouteService, com fallback automático caso o serviço externo esteja indisponível.

## 🛠 Stack técnica

| Camada               | Tecnologia                                                                       |
| -------------------- | -------------------------------------------------------------------------------- |
| Framework            | [Next.js 16](https://nextjs.org) (App Router, Server Components, Route Handlers) |
| Linguagem            | TypeScript                                                                       |
| UI                   | React 19, Tailwind CSS 4                                                         |
| Mapas                | Leaflet / React-Leaflet + tiles OpenStreetMap                                    |
| Banco de dados       | PostgreSQL                                                                       |
| ORM                  | Prisma 7 (com adapter `@prisma/adapter-pg`)                                      |
| Autenticação         | NextAuth v5 (Credentials + JWT), senhas com bcrypt                               |
| Validação            | Zod                                                                              |
| IA generativa        | Google Gemini (previsão de excedente e estimativa de fatores ambientais)         |
| Geolocalização/rotas | OpenRouteService (matriz de distâncias reais)                                    |
| E-mail transacional  | Resend                                                                           |
| Deploy               | Vercel (incl. Cron Jobs)                                                         |

## 🏗 Arquitetura

O projeto segue uma separação clara de responsabilidades dentro do App Router:

- **`app/api/**`** — Route Handlers finos: validam entrada (Zod), checam autenticação/autorização e delegam para os _services_.
- **`services/**`** — regra de negócio (matching, geração de relatórios ODS, envio de notificações, webhooks, monitoramento, admin).
- **`lib/**`** — infraestrutura reutilizável: cache, geo, IA, e-mail, PDF/CSV, logger, proteção SSRF, cliente Prisma.
- **`components/**`** — UI (design system próprio + páginas específicas de dashboard/admin).
- **`prisma/`** — schema, migrations versionadas e seed de dados de demonstração.

Alguns pontos de destaque de engenharia:

- **Cache em memória com invalidação por chave/entidade** (`lib/cache`), usado em listagens de excedentes, matches e métricas administrativas — reduz carga no banco sem introduzir dependência externa (Redis) para o escopo do projeto.
- **Fallback resiliente de IA**: previsão de excedente e cálculo de fatores ambientais (água virtual, CO₂, área agrícola) usam Gemini, mas caem automaticamente para uma heurística determinística se a IA estiver indisponível — o sistema nunca trava por causa de um provedor externo.
- **Sistema de webhooks assinados (HMAC)** para integrações externas, com fila de reentrega, backoff e proteção anti-SSRF (bloqueia URLs que resolvam para IPs privados/rede interna, revalidando DNS a cada envio).
- **Monitoramento próprio**: erros da aplicação são agrupados por hash (mensagem + stack) em `ErroSistema`, e métricas de desempenho por rota/hora são agregadas em `MetricaRota` — um mini-APM interno, sem dependência de serviço pago.
- **Notificações por e-mail configuráveis por usuário**, com preferências por tipo de evento e fila de reenvio em caso de falha.

## 🗃 Modelo de dados

Principais entidades (veja `prisma/schema.prisma` para o detalhamento completo):

- **`Usuario`** — conta de acesso (papel: `ESTABELECIMENTO`, `INSTITUICAO` ou `ADMIN`), vinculada a um `Estabelecimento` ou `Instituicao`.
- **`Estabelecimento`** — feira, mercado ou produtor; possui geolocalização e excedentes.
- **`Instituicao`** — ONG, banco de alimentos ou cozinha solidária; possui geolocalização e capacidade opcional em kg.
- **`Excedente`** — lote de alimento disponível (tipo, quantidade, prazo), com status `DISPONIVEL → RESERVADO → COLETADO` (ou `EXPIRADO`).
- **`Match`** — o convite/relação entre um excedente e uma instituição, com posição na fila, distância, prazo de expiração e métricas de impacto (água virtual, CO₂ evitado, área agrícola), passando por `FILA → PENDENTE → CONFIRMADO → CONCLUIDO` (ou `CANCELADO`/`EXPIRADO`).
- **`WebhookSubscription` / `WebhookEntrega`** — integrações externas orientadas a eventos.
- **`NotificacaoEmail` / `PreferenciaNotificacao`** — notificações transacionais e opt-in por evento.
- **`ErroSistema` / `MetricaRota`** — observabilidade interna.
- **`Log`** — trilha de auditoria de ações sensíveis dos usuários.

## 📁 Estrutura de pastas

```
src/
├── app/
│   ├── (auth)/            # login, registro
│   ├── (site)/             # dashboard, excedentes, cadastro, preferências, sobre
│   ├── admin/               # painel administrativo (logs, monitoramento, webhooks, usuários)
│   ├── api/                 # Route Handlers (REST)
│   └── docs/                 # documentação da API (OpenAPI)
├── components/               # design system + componentes de página
├── lib/
│   ├── ai/                  # integração Gemini (previsão + métricas ambientais)
│   ├── cache/                 # cache em memória com TTL e invalidação
│   ├── geo/                   # Haversine + OpenRouteService
│   ├── http/                  # respostas padronizadas, SSRF guard, auth de cron
│   ├── schemas/                # validação Zod por domínio
│   └── hooks/                  # hooks de dados para o client
├── services/                  # regra de negócio por domínio
└── types/                     # tipos compartilhados (domínio, API, admin)

prisma/
├── schema.prisma
├── migrations/
└── seed.ts
```

## 🔌 Endpoints da API

A API é REST, documentada via OpenAPI em [`/api/docs`](http://localhost:3000/api/docs) (spec em `src/lib/openapi/spec.json`) e navegável em `/docs`.

| Domínio          | Rotas principais                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| Autenticação     | `POST /api/auth/registrar`, `/api/auth/[...nextauth]`                                             |
| Estabelecimentos | `GET/POST /api/estabelecimentos`, `GET/PATCH /api/estabelecimentos/:id`                           |
| Instituições     | `GET/POST /api/instituicoes`, `GET/PATCH /api/instituicoes/:id`, `GET /api/instituicoes/:id/rota` |
| Excedentes       | `GET/POST /api/excedentes`, `GET/PATCH/DELETE /api/excedentes/:id`                                |
| Matching         | `GET/POST /api/match`, `GET/PATCH /api/match/:id`, `POST /api/match/expirar` (cron)               |
| Previsão         | `POST /api/previsao` (previsão de excedente via IA)                                               |
| Relatórios       | `GET /api/relatorios/ods` (PDF/CSV com métricas ODS)                                              |
| Métricas         | `GET /api/metrics` (métricas públicas agregadas)                                                  |
| Notificações     | `GET/PATCH /api/usuario/preferencia-notificacao`, `POST /api/notificacoes/reentregar`             |
| Webhooks         | `POST /api/webhooks/reentregar` + CRUD completo em `/api/admin/webhooks`                          |
| Admin            | dashboard, logs, monitoramento de erros e desempenho, gestão de usuários e notificações           |

Todas as rotas administrativas exigem sessão com `role = ADMIN`; rotas de cron exigem o header `Authorization: Bearer <CRON_SECRET>`.

## 🚀 Como rodar o projeto

### Pré-requisitos

- Node.js **≥ 20.9**
- PostgreSQL (local, Docker ou serviço gerenciado)
- Chave de API do Google Gemini (opcional — há fallback heurístico)
- Chave da OpenRouteService (opcional — há fallback por Haversine)
- Chave da Resend (opcional — necessária apenas para envio de e-mails reais)

### Passo a passo

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env
# edite o .env com sua DATABASE_URL e demais chaves

# 3. Rodar as migrations
npm run prisma:migrate

# 4. (Opcional) Popular o banco com dados de demonstração
npm run db:seed

# 5. Subir o servidor de desenvolvimento
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

## 🔑 Variáveis de ambiente

| Variável                          | Descrição                                                     |
| --------------------------------- | ------------------------------------------------------------- |
| `DATABASE_URL`                    | String de conexão do PostgreSQL                               |
| `NEXTAUTH_SECRET`                 | Segredo usado para assinar sessões JWT                        |
| `NEXTAUTH_URL`                    | URL base da aplicação (para o NextAuth)                       |
| `NODE_ENV`                        | Ambiente de execução                                          |
| `NEXT_PUBLIC_APP_URL`             | URL pública usada por chamadas server-to-server               |
| `NEXT_PUBLIC_APP_NAME`            | Nome da aplicação exibido na UI                               |
| `MATCH_RAIO_KM_PADRAO`            | Raio padrão (km) de busca de instituições no matching         |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Credenciais do motor de previsão e métricas ambientais por IA |
| `OPENROUTESERVICE_API_KEY`        | Chave para cálculo de distância/rota real                     |
| `NEXT_PUBLIC_OSM_TILE_URL`        | URL do tile server usado nos mapas                            |
| `CRON_SECRET`                     | Segredo que protege as rotas de cron/manutenção               |
| `RESEND_API_KEY` / `EMAIL_FROM`   | Credenciais para envio de e-mails transacionais               |

## 📜 Scripts disponíveis

| Script                    | Descrição                                        |
| ------------------------- | ------------------------------------------------ |
| `npm run dev`             | Inicia o servidor de desenvolvimento             |
| `npm run build`           | Gera o build de produção                         |
| `npm run start`           | Sobe o servidor em modo produção                 |
| `npm run lint`            | Roda o ESLint                                    |
| `npm run prisma:generate` | Gera o Prisma Client                             |
| `npm run prisma:migrate`  | Aplica migrations em ambiente de desenvolvimento |
| `npm run prisma:deploy`   | Aplica migrations em produção                    |
| `npm run prisma:studio`   | Abre o Prisma Studio                             |
| `npm run db:seed`         | Popula o banco com dados de demonstração         |

## 🔒 Segurança

- Senhas armazenadas com **bcrypt**; sessões via **JWT** (NextAuth v5).
- **Proteção anti-SSRF** nas URLs de webhook: valida host contra listas de bloqueio e resolve DNS para rejeitar IPs de rede privada/interna (incluindo o endpoint de metadados de nuvem 169.254.169.254), revalidando a cada disparo para mitigar DNS rebinding.
- **Assinatura HMAC** dos payloads de webhook, permitindo que o consumidor valide a autenticidade da entrega.
- Comparação de segredos em **tempo constante** (`timingSafeEqual`) na autenticação das rotas de cron.
- Autorização por papel (`ESTABELECIMENTO` / `INSTITUICAO` / `ADMIN`) aplicada em cada rota sensível.
- Trilha de auditoria (`Log`) para ações relevantes (login, geração de matches, cancelamentos etc.).

## 📊 Observabilidade

- **Erros da aplicação** são capturados, agrupados por hash e classificados por nível (`WARN`/`ERROR`/`FATAL`) na tabela `ErroSistema`, visíveis no painel `/admin/monitoramento`.
- **Métricas de desempenho por rota** (total de requisições, erros, duração média/máxima) são agregadas por hora em `MetricaRota`.
- **Webhooks e e-mails** têm status, tentativas e histórico de entrega rastreáveis para diagnóstico de falhas de integração.

<p align="center">Feito com 💚 para reduzir o desperdício de alimentos e aproximar quem doa de quem precisa.</p>
