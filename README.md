# ReColhe

**Português** · [English](README.en.md)

**Antes de virar lixo, vira comida na mesa de alguém.** A ReColhe conecta excedentes de feiras, mercados e produtores a ONGs, bancos de alimentos e cozinhas solidárias próximas, e mede o impacto ambiental e social de cada doação.

O ReColhe começou como projeto acadêmico, no Hackathon PUC Minas (Desafio ODS 2026), e depois virou um projeto pessoal, desenvolvido somente por mim.

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini_API-8E75B2?logo=googlegemini&logoColor=white)

**Demo:** https://maria-brito15.github.io/recolhe/ ([em inglês](https://maria-brito15.github.io/recolhe/en/))

![Página inicial do ReColhe e telas de previsão e rota no celular](docs/telas.webp)

## Sumário

- [Demonstração no navegador](#demonstração-no-navegador)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Como funciona](#como-funciona)
- [Como executar](#como-executar)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Modelo de dados](#modelo-de-dados)
- [API](#api)
- [Decisões de implementação](#decisões-de-implementação)
- [Segurança](#segurança)
- [Testes](#testes)
- [Limitações](#limitações)

## Demonstração no navegador

O GitHub Pages só hospeda arquivos, e manter um servidor e um banco no ar tem custo. Por isso a demonstração leva os dois para dentro do navegador: as rotas, as regras e as validações são as deste repositório, e o banco é um PostgreSQL em WebAssembly ([PGlite](https://pglite.dev)) com as mesmas migrações. A suíte de testes do app também roda sobre esse banco.

O que muda: os dados ficam só no navegador de quem acessa, e-mails e webhooks não saem de verdade, a previsão usa a conta estatística no lugar da IA e a rota usa distância em linha reta.

```bash
npm run demo:test    # testes do app sobre o PGlite
npm run demo:build   # gera o site estático em .demo/out
```

A demonstração existe em português e em inglês, cada uma com os seus dados. A tradução é feita na montagem, a partir de [`demo/idiomas/en.txt`](demo/idiomas/en.txt), e a montagem para se algum texto de tela ficar sem tradução. O aplicativo completo continua só em português.

O código da adaptação está em [`demo/`](demo). O envio para a `main` publica a nova versão.

## Funcionalidades

- Cadastro de excedentes, com tipo, quantidade e prazo de retirada
- Convites às instituições próximas, em fila e com prazo de confirmação
- Previsão de excedentes com IA
- Relatório de impacto em PDF ou CSV: CO₂, água virtual, área agrícola e refeições
- Rota de coleta no mapa, com as paradas em ordem e link para o Google Maps
- Local escolhido no mapa ou pela localização do aparelho
- Interface feita primeiro para o celular
- Avisos por e-mail, com preferências por tipo de evento
- Painel administrativo com usuários, registros, erros, desempenho e webhooks

## Tecnologias

| Camada | Escolha |
|---|---|
| Framework | Next.js 16 (App Router) e React 19 |
| Linguagem | TypeScript |
| Estilos | Tailwind CSS 4 |
| Banco de dados | PostgreSQL com Prisma 7 |
| Autenticação | NextAuth v5 e bcrypt |
| Validação | Zod |
| IA | Google Gemini |
| Mapas e rotas | Leaflet, OpenStreetMap e OpenRouteService |
| E-mail | Resend |
| Testes | Vitest, com PostgreSQL real |
| Hospedagem | Vercel, com tarefas agendadas |

## Como funciona

1. O estabelecimento cadastra o excedente.
2. O sistema busca instituições no raio definido, primeiro em linha reta (Haversine) e depois pela rota real.
3. Até três instituições recebem o convite ao mesmo tempo, e as outras aguardam na fila.
4. Cada convite vale por 2 horas. Se expirar ou for cancelado, a próxima da fila é chamada.
5. Depois da coleta, o sistema calcula o impacto da doação.

### A fila: algoritmo de Efraimidis-Spirakis

Se a fila fosse só por distância, a instituição mais próxima de uma feira receberia sempre o primeiro convite. Se fosse um sorteio simples, quem está a 9 km teria a mesma chance de quem está na esquina. O algoritmo de Efraimidis-Spirakis fica no meio: é um **sorteio com pesos, sem repetição**, feito em uma passada.

Para cada instituição dentro do raio e com capacidade:

1. **Peso.** Quanto mais perto, maior: `peso = 1 / (distância em km + 0,5)`. O 0,5 evita divisão por zero e impede que alguém a poucos metros leve quase toda a chance.
2. **Número aleatório.** Sorteia-se `u`, entre 0 e 1.
3. **Chave.** Calcula-se `chave = u^(1 / peso)`. Como `u` é menor que 1, um peso pequeno gera um expoente grande e empurra a chave para perto de zero.
4. **Ordem.** A fila é a lista de chaves, da maior para a menor.

A propriedade que torna isso útil: a chance de uma instituição ficar em primeiro é exatamente o peso dela dividido pela soma dos pesos. O mesmo vale para o segundo lugar entre as que sobraram, e assim por diante.

| Instituição | Distância | Peso | Chance de ser a primeira | `u` sorteado | Chave | Posição |
|---|---|---|---|---|---|---|
| A | 1 km | 0,667 | 62% | 0,40 | 0,40^1,5 = 0,25 | 3ª |
| B | 3 km | 0,286 | 27% | 0,85 | 0,85^3,5 = 0,57 | 1ª |
| C | 8 km | 0,118 | 11% | 0,90 | 0,90^8,5 = 0,41 | 2ª |

Neste sorteio B saiu na frente, mas em muitos sorteios A seria a primeira em cerca de 62% deles.

O custo é o de ordenar a lista, `O(n log n)`, e não é preciso recalcular probabilidades a cada posição. O sorteio usa a distância em linha reta; a distância pelas ruas, quando disponível, é calculada depois para as cinco primeiras e não muda a ordem. O código está em [`src/lib/matching.ts`](src/lib/matching.ts).

Referência: P. S. Efraimidis e P. G. Spirakis, *Weighted random sampling with a reservoir*, Information Processing Letters, 2006.

## Como executar

```bash
git clone https://github.com/maria-brito15/recolhe.git
cd recolhe
```

É preciso ter Node.js 22+ e PostgreSQL.

```bash
npm install
cp .env.example .env
npm run prisma:deploy
npm run db:seed          # opcional: dados de demonstração
npm run dev              # http://localhost:3000
```

O seed cria contas de demonstração com a senha `recolhe123`: `feira@recolhe.com`, `mercado@recolhe.com` e `produtor@recolhe.com` doam; `ong@recolhe.com`, `banco@recolhe.com` e `cozinha@recolhe.com` recebem; `admin@recolhe.com` administra. Ele apaga os excedentes existentes e não roda em produção.

### Com Docker

```bash
cp .env.example .env     # preencha NEXTAUTH_SECRET
docker compose up --build
docker compose run --rm migrate npm run db:seed   # opcional
```

### Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | Conexão com o PostgreSQL |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | Segredo das sessões e endereço da aplicação |
| `NEXT_PUBLIC_APP_URL` | Endereço público, usado na imagem de compartilhamento |
| `MATCH_RAIO_KM_PADRAO` | Raio de busca, em km |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | IA, opcional |
| `OPENROUTESERVICE_API_KEY` | Rotas reais, opcional |
| `NEXT_PUBLIC_OSM_TILE_URL` | Servidor dos mapas |
| `CRON_SECRET` | Protege as tarefas agendadas |
| `RESEND_API_KEY`, `EMAIL_FROM` | Envio de e-mails, opcional |

Sem as chaves de IA e de rotas, o sistema usa cálculos próprios no lugar.

### Scripts

| Comando | O que faz |
|---|---|
| `npm run build` | Gera a versão de produção |
| `npm start` | Inicia a versão de produção |
| `npm run lint` | Executa o ESLint |
| `npm run typecheck` | Confere os tipos |
| `npm test` | Roda os testes |
| `npm run prisma:deploy` | Aplica as migrações em produção |
| `npm run prisma:studio` | Abre o Prisma Studio |

## Estrutura do projeto

```
src/
├── app/            # páginas, painel administrativo e rotas da API
├── components/     # componentes de interface
├── services/       # regras de negócio por assunto
├── lib/            # IA, cache, mapas, e-mail, validação e segurança
└── types/          # tipos compartilhados
prisma/
├── schema.prisma   # modelo de dados
├── migrations/
└── seed.ts         # dados de demonstração
demo/               # versão que roda só no navegador
```

## Modelo de dados

| Entidade | Papel |
|---|---|
| `Usuario` | Conta de estabelecimento, instituição ou administrador |
| `Estabelecimento` | Feira, mercado ou produtor |
| `Instituicao` | ONG, banco de alimentos ou cozinha solidária |
| `Excedente` | Lote de alimento: `DISPONIVEL` → `RESERVADO` → `COLETADO`, ou `EXPIRADO` |
| `Match` | Convite: `FILA` → `PENDENTE` → `CONFIRMADO` → `CONCLUIDO`, ou `CANCELADO` e `EXPIRADO` |
| `WebhookSubscription`, `WebhookEntrega` | Integrações externas |
| `NotificacaoEmail`, `PreferenciaNotificacao` | Avisos por e-mail |
| `ErroSistema`, `MetricaRota`, `Log` | Monitoramento e auditoria |

## API

A documentação completa fica em `/docs`, com a aplicação em execução.

| Assunto | Rotas |
|---|---|
| Autenticação | `/api/auth/registrar`, `/api/auth/[...nextauth]` |
| Estabelecimentos | `/api/estabelecimentos`, `/api/estabelecimentos/:id` |
| Instituições | `/api/instituicoes`, `/api/instituicoes/:id`, `/api/instituicoes/:id/rota` |
| Excedentes | `/api/excedentes`, `/api/excedentes/:id` |
| Convites | `/api/match`, `/api/match/:id`, `/api/match/expirar` |
| Previsão | `/api/previsao` |
| Relatório | `/api/relatorios/ods` |
| Auditoria | `/api/admin/logs`, `/api/admin/logs/acoes` |
| Métricas públicas | `/api/metrics` |
| Notificações | `/api/usuario/preferencia-notificacao`, `/api/notificacoes/reentregar` |
| Webhooks | `/api/admin/webhooks`, `/api/webhooks/reentregar` |

As rotas administrativas exigem o perfil `ADMIN`. As tarefas agendadas exigem o cabeçalho `Authorization: Bearer <CRON_SECRET>`.

O `vercel.json` agenda as tarefas a cada 15 minutos, o que pede um plano da Vercel que aceite essa frequência. Em outro caso, chame as mesmas rotas por um agendador externo.

## Decisões de implementação

- **Rotas finas.** As rotas validam a entrada e a permissão. As regras ficam em `services/`.
- **Serviços externos opcionais.** Se a IA ou o serviço de rotas falhar, um cálculo próprio assume.
- **Cache em memória.** Reduz as consultas ao banco sem exigir um serviço como o Redis.
- **Monitoramento próprio.** Erros são agrupados, e o desempenho de cada rota é medido por hora no próprio banco.

## Segurança

- Senhas protegidas com bcrypt e sessões em JWT
- Permissões por perfil em cada rota sensível
- Webhooks assinados com HMAC, com novas tentativas em caso de falha
- Bloqueio de webhooks para endereços internos (proteção contra SSRF), com nova verificação de DNS a cada envio
- Comparação de segredos em tempo constante
- Registro de auditoria das ações importantes
- Limite de tentativas de login e de cadastro, guardado na memória de cada instância

## Testes

Os testes apagam os dados do banco que usam. Por segurança, só aceitam um banco local com nome terminado em `_test`.

```bash
docker run -d --name recolhe-teste -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=recolhe_test -p 55432:5432 postgres:16-alpine
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:55432/recolhe_test npm test
```

## Limitações

- Sem as chaves de IA, rotas e e-mail, a previsão e as distâncias usam cálculos próprios, e os avisos não são enviados.
- O limite de tentativas de login fica na memória de cada instância.
- As tarefas a cada 15 minutos pedem um plano da Vercel que aceite essa frequência, ou um agendador externo.
- Água, CO₂e e área agrícola são estimativas por tipo de alimento, não medições.

---

Desenvolvido por [Duda P. Brito](https://dudabrito.netlify.app/)

Se este projeto te ajudou, [me paga um café no Ko-fi](https://ko-fi.com/dudapbrt) ☕
