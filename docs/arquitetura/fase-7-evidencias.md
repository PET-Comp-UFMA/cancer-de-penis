# Fase 7 — evidências de operação e verificação

## Estado da entrega

- Branch: `feature/refatorarcodigoDDDhex`.
- Base revisada: `538306a`.
- Escopo executado: documentação derivada, revisão C4/UML/ER, diagramas Mermaid, PNGs, CI mínimo, índice, rastreabilidade e organização no Drive.
- Alterações de aplicação, migrations e banco remoto: nenhuma nesta fase.
- Alterações locais preexistentes: preservadas, inclusive os arquivos protegidos pelo pedido do projeto.

## Evidências consolidadas

| Área | Evidência | Situação |
|---|---|---|
| Pages Router e APIs | `src/pages/**` e handlers de `src/pages/api/**` | comprovado no código |
| Auth | `src/modules/auth/{domain,application,server,infrastructure}` e testes de auth | comprovado no código; execução final registrada abaixo |
| Formulários | ports, use cases, mappers, adapter PostgreSQL e APIs | comprovado no código; execução final registrada abaixo |
| Instrumentos | projeção pública, apresentação e scoring | comprovado no código/testes |
| Avaliações | `src/modules/avaliacoes/**`, `/api/avaliacoes/[catalogKey]` | código e testes puros executados; cenário publicado coberto pela integração de formulários; transitório |
| Banco local | migrations `001`–`007`, `scripts/db-migrate.ts` e `app_private.admin_forms` com JSONB | comprovado pela árvore local |
| Banco configurado/pgAdmin | `npm run db:check` e `npm run db:schema-check` | confirmado: banco `postgres`, migrations `001`–`007` e cinco tabelas em `app_private`; o papel runtime não lê o ledger por desenho |
| CI | `.github/workflows/ci.yml` | versionado localmente; execução no GitHub ainda não observada |
| Vercel | `vercel.json` com cron de keepalive | configuração local comprovada; Preview/Production não verificados |

## Verificações executadas nesta fase

Preencher somente com resultados realmente observados:

| Comando/verificação | Resultado | Observação |
|---|---|---|
| `npm run lint` | passou — 0 erros, 1 warning | warning existente em `src/shared/components/Header.tsx:44` por uso de `<img>` |
| `npm run typecheck` | passou | TypeScript sem erros |
| `npm run test:scoring` | passou — 15/15 | scoring e fixtures existentes; nenhuma regra clínica alterada |
| testes puros direcionados | passou — 31/31 | auth application, avaliação, formulários, instrumentos, projeção pública e pool |
| `npm run test:auth` | passou — 11/11 | PostgreSQL temporário isolado |
| `tests/formularios.integration.test.ts` | passou — 10/10 | publicação, RLS, revisão, snapshot e API com PostgreSQL temporário |
| `npm run test:auth:browser` | passou — 1/1 | login, troca obrigatória, logout e layout mobile |
| `npm run build` | não concluído | ficou sem nova saída após `Creating an optimized production build` por mais de 2 minutos; interrompido. O TypeScript do build havia concluído |
| `npm run build -- --webpack` | passou | build de produção compilado, páginas geradas e rotas listadas |
| `npm run db:check` | passou | `SELECT 1` e tabela de autenticação encontrada |
| `npm run db:schema-check` | passou | leitura somente de banco, papel, ledger de migrations e tabelas `app_private` |
| renderização Mermaid | concluída | doze diagramas revisados e renderizados/validados pelo plugin |
| exportação PNG | passou — 12/12 | gerados pelo script reprodutível, conferidos visualmente e enviados ao Drive |
| salvamento Mermaid | parcial | três salvos; limite da conta atingido para os demais |
| organização Drive | concluída | subpasta criada em `03 - Figuras e Tabelas` |

## Limitações e próximos gates

1. O papel runtime não possui permissão para ler `schema_migrations`; o diagnóstico usou apenas a `DATABASE_ADMIN_URL` local e consultas `SELECT`.
2. O workflow GitHub Actions foi criado localmente; a execução no GitHub só será comprovada após push/PR.
3. O fluxo Preview/Production da Vercel não foi usado como evidência nesta entrega.
4. A consulta do pgAdmin/configuração local não autoriza executar migrations, seed, DDL ou DML.
5. A limitação do plano Mermaid não impede a entrega: todas as fontes `.mmd` e PNGs estão no repositório/Drive, e os diagramas foram renderizados/validados pelo plugin.
6. Não foram executados nesta fase migrations remotas nem smoke test de Preview/Production.
