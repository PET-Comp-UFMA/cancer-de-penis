# Gates da Fase 7 — evidências de TCC e operação

## Escopo

- Branch: `feature/refatorarcodigoDDDhex`.
- Base revisada: `538306a`.
- Fase: documentação visual, rastreabilidade e operação; sem alteração de aplicação, migration ou banco remoto.

## Resultado dos gates

| Gate | Evidência | Resultado |
|---|---|---|
| Diagramas Mermaid | `docs/arquitetura/diagramas/*.mmd` | 12 fontes revisadas e renderizadas/validadas pelo plugin Mermaid Chart |
| PNGs | `docs/arquitetura/diagramas/png/*.png` | 12 imagens geradas e conferidas para publicação no Drive |
| Contexto e containers | `01-contexto-componentes.mmd`, `10-containers-c4.mmd` | contexto e containers C4 separados; monólito modular não representado como microsserviços |
| Componentes e dependências | `02-dependencias-modulos.mmd` | ports, adapters e composition root com direção explícita |
| Modelo de dados | `03-er-conceitual.mmd`, `04-er-fisico-atual.mmd` | classes de domínio separadas do ER físico; JSONB e ledger preservados |
| Fluxos de negócio | `05` a `08`, `12` | estados, publicação, avaliação, autenticação e edição separados por cenário |
| Implantação e operação | `09-operacao-deploy.mmd`, `11-pipeline-entrega-operacao.mmd` | runtime separado de CI/CD e rotinas administrativas |
| Rastreabilidade | `fase-7-rastreabilidade.md` | fluxo → código → teste → diagrama registrado |
| Drive | pasta `Fase 7 - Diagramas Mermaid - Arquitetura DDD Hexagonal` e subpasta `PNGs — diagramas revisados` | 12 fontes, documentação e 12 PNGs listados/confirmados após sincronização |
| Lint | saída do `npm run lint` | passou; 0 erros e 1 warning não bloqueante em `Header.tsx` |
| Typecheck | saída do `npm run typecheck` | passou |
| Scoring | saída do `npm run test:scoring` | passou; 15/15 |
| Testes puros | execução direcionada com `tsx --test` | passou; 31/31 |
| Build | saída do `npm run build -- --webpack` | passou; compilação de produção e rotas concluídas |
| Integração auth | `npm run test:auth` | passou; 11/11 com PostgreSQL temporário |
| Integração formulários | `tests/formularios.integration.test.ts` | passou; 10/10 com PostgreSQL temporário |
| Browser | `npm run test:auth:browser` | passou; 1/1 |
| Banco remoto | `npm run db:check` e `npm run db:schema-check` | passou; `postgres`, migrations 001–007 e cinco tabelas `app_private` |

## Decisões de apresentação

1. O diagrama ER conceitual mostra o modelo de domínio desejado para o TCC, não tabelas existentes.
2. O diagrama ER físico mostra um recorte do schema confirmado pelas migrations locais e pelo ledger criado por `scripts/db-migrate.ts`: `admin_users`, `admin_sessions`, `auth_rate_limits`, `schema_migrations` e `admin_forms` com JSONB.
3. A avaliação é transitória: o cliente envia IDs e revisão; o servidor relê o snapshot, calcula em memória e não persiste respostas, score, resultado ou identidade.
4. O workflow CI está versionado localmente; sua execução no GitHub e o vínculo Preview/Production ainda não foram observados.
5. Nenhum diagrama introduz regras clínicas novas ou apresenta PENRISK/QUALIPEN como clinicamente validados.

## Pendências externas que permanecem

- comprovar execução do workflow no GitHub após push/PR;
- comprovar vínculo e smoke test de Preview/Production na Vercel;
- decidir, separadamente, se será necessário um smoke test público após disponibilização de uma URL revisável.
