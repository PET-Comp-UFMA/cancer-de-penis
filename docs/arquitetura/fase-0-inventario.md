# Fase 0 — inventário e linha de base

## Escopo e autoridade

Este documento registra a base local observada antes de qualquer movimentação de produção.

- Branch: `feature/refatorarcodigoDDDhex`.
- Commit de referência: `538306a1047330776d1d8d6ff4d0b029c172d4ef` (`538306a`).
- Alterações locais protegidas e preexistentes: `README.md`, `docs/requirements/functional-requirements.md`, `docs/testing/test-plan.md` e `docs/status-primeira-versao-2026-09-22.txt`.
- “Confirmado” significa observado no código desta base; “histórico” significa documentado nos arquivos de auditoria/status; “futuro” significa proposta do plano, não comportamento disponível.

## Stack e comandos

O `package.json` confirma Next `^16.3.5`, React/React DOM `19.2.3`, TypeScript `^5`, MUI `^7.3.7`, `pg` `^8.23.0`, Argon2 `^2.2.1`, ESLint `^9` e Playwright `^1.63.0`. A aplicação usa Next Pages Router, TypeScript estrito, alias `@/*` para `src/*` e PostgreSQL acessado por `pg`.

Scripts observados: `dev`, `build`, `start`, `lint`, `typecheck`, `db:migrate`, `admin:create`, `admin:reset`, `admin:disable`, `auth:secret`, `test:auth`, `test:auth:browser`, `test:scoring`, `db:check`, `db:configure`, `db:runtime`, `db:seed:formularios`, `db:instrumentos` e `db:enderecos`.

Os resultados dos gates desta entrega ficam registrados separadamente em `docs/arquitetura/gates-fase-0.md`; este inventário não presume aprovação de comandos que não tenham sido executados.

## Rotas e entradas

### Pages públicas

- `/`, `/autores`, `/locais`.
- `/tela-avaliacao` e `/tela-avaliacao/[catalogKey]`.
- `/tela-avaliacao/[catalogKey]/autores`, `/formulario` e `/resultado`.

### Pages administrativas

- `/admin/login`, `/admin`, `/admin/formularios`, `/admin/formularios/novo`, `/admin/formularios/[id]` e `/admin/alterar-senha`.
- A proteção usa `src/modules/auth/server/page-auth.ts`; a sessão é resolvida no servidor.

### API

- `/api/keepalive`.
- `/api/auth/login`, `/logout`, `/session` e `/change-password`.
- `/api/formularios`, `/api/formularios/[id]`, `/api/formularios/publicados` e `/api/formularios/publicados/[catalogKey]`.

As páginas de avaliação usam `getPublicFormPageProps`/`getServerPublicFormDefinition` em `src/modules/instrumentos/server/public-form.ts`. Os handlers de `src/pages/api` são a entrada HTTP atual; SSR é usado para carregar a definição pública.

## Módulos e fluxos

Bounded contexts pragmáticos confirmados: `auth` (contas, sessões, papéis e credenciais), `formularios` (edição, propriedade, revisão e publicação), `instrumentos` (projeção pública, questionário, resultado e scoring), `autores`, `centros-atendimento` e `inicio`. `avaliacoes` não existe nesta base; é módulo futuro do plano.

Fluxo administrativo confirmado: login próprio no servidor → sessão/cookies e CSRF → páginas protegidas → criação/edição/salvamento manual do formulário → validação de definição → publicação/despublicação → revisão otimista e snapshot publicado. O proprietário é derivado da sessão; o repositório de formulários acessa diretamente o pool e SQL.

Fluxo público confirmado: biblioteca de publicados → leitura por `catalogKey` → SSR de uma definição pública → páginas de início, autores e questionário. `toPublicDefinition()` converte o agregado editável para o contrato público. No questionário, o fluxo já implementado é `FormQuestionnaire` → `computeScore` → `ScoringSessionContext` → `FormResult`; respostas e resultado permanecem apenas em memória durante a navegação, e acesso direto/recarregamento não recupera a sessão. Não há tabela de respostas ou resultados individuais. Homologação browser/E2E desse fluxo ainda é uma lacuna registrada nos gates.

## Dependências e acoplamentos atuais

- `formularios/application/service.ts` importa diretamente `formularios/infrastructure/repository.ts`.
- `auth/application/service.ts` atua como camada fina sobre infraestrutura.
- `auth/infrastructure/db.ts` fornece o pool usado também por formulários e keepalive.
- Repositórios de autenticação e formulários misturam SQL, transações, mapeamento e regras de operação.
- Componentes React de instrumentos consomem modelos públicos e o scoring existente; a separação server-side de avaliação é futura.
- Não há ports TypeScript em `application/ports`, nem pool compartilhado em `src/shared`.

Esses itens são diagnóstico confirmado, não autorização para refatorá-los nesta fase.

## Banco, migrations e segurança

As migrations presentes são:

| Migration | Estado registrado |
|---|---|
| `001_auth.sql` | cria `admin_users`, `admin_sessions`, `auth_rate_limits` e índice de sessões |
| `002_formularios.sql` | cria `app_private.admin_forms`, estado inicial, metadados, proprietário, índice e RLS base |
| `003_formularios_publicos.sql` | índice e policy de leitura pública para publicados |
| `004_formularios_dois_estados.sql` | consolida `unpublished`/`published` e policies de owner update/delete |
| `005_formularios_definicao.sql` | adiciona `definition jsonb`, `revision` e policy de insert |
| `006_formularios_publicacao_snapshot.sql` | adiciona `published_definition jsonb`, `published_revision`, `published_at`, backfill/index de snapshot |
| `007_formularios_endereco_unico.sql` | migration presente para unicidade do endereço público |

O modelo atual é `app_private.admin_forms` com rascunho em JSONB, `revision` para concorrência otimista e snapshot JSONB separado para publicação. RLS limita operações administrativas ao proprietário e permite leitura pública do estado publicado, conforme as policies das migrations. O status e o snapshot publicado são distintos do rascunho.

Privacidade confirmada: não existem tabelas de pacientes, respostas ou resultados individuais; respostas são transitórias no cliente. Cookies, CSRF, Argon2id, expiração/revogação de sessão, rate limit e roles pertencem ao fluxo de autenticação existente. Não expor credenciais, hashes ou variáveis server-side em documentação nova.

Regras clínicas: PENRISK e QUALIPEN não devem ser alterados por inferência. O histórico registra lacunas de fonte oficial e limitações de pesos/faixas; este inventário não cria nem valida novas regras clínicas.

## Divergências entre plano, histórico e código

- O plano descreve uma arquitetura alvo com ports, casos de uso e um futuro módulo `avaliacoes`; esses elementos não estão implementados integralmente no commit de referência.
- O histórico de 22/09/2026 registra que publicação/snapshot, editor e scoring foram evoluídos em momentos diferentes e que a disponibilidade de migrations no banco pode divergir da árvore local. Isso não foi revalidado contra um banco nesta tarefa.
- O código atual tem `src/modules/instrumentos/domain/scoring.ts` e testes de scoring, embora o status histórico descreva o fluxo público de resultado como pendente. Portanto, “motor existente” e “fluxo público completo” são fatos distintos.
- O plano recomenda histórico relacional versionado; o schema local continua JSONB e não há migration para esse modelo.

## Limites da Fase 0

Esta fase somente documenta, registra ADRs, monta a matriz e adiciona uma caracterização de projeção pública. Não move arquivos, não cria ports/use-cases, não cria `src/modules/avaliacoes`, não muda schema/migrations, cookies, rotas, scoring ou regras PENRISK/QUALIPEN, e não persiste respostas, resultados ou pacientes. Qualquer decisão de refatoração, normalização ou avaliação server-side pertence às fases seguintes e exige validação própria.
