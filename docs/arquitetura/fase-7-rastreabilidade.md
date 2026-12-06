# Fase 7 — matriz de rastreabilidade visual

| Fluxo ou requisito | Código principal | Teste identificado | Status da execução nesta fase | Diagrama |
|---|---|---|---|---|
| Entrada Pages/API/SSR e monólito modular | `src/pages/**`, `src/modules/**` | `npm run typecheck`, `npm run test:auth:browser` | passou; smoke público/Preview ainda pendente | `01-contexto-componentes`, `02-dependencias-modulos`, `10-containers-c4` |
| Inversão por ports em formulários | `src/modules/formularios/application/ports/**`, `server/service.ts`, adapter PostgreSQL | `tests/formularios.application.test.ts` | passou no conjunto puro 31/31 | `01`, `02` |
| Pool compartilhado, TLS e timeouts | `src/shared/infrastructure/postgres/pool.ts` | `tests/postgres-pool.compatibility.test.ts` | passou no conjunto puro 31/31 | `01`, `09` |
| Ownership, RLS e sessões | `src/modules/auth/**`, `src/modules/formularios/infrastructure/repository.ts`, migrations `001`–`004` | `tests/auth.integration.test.ts`, `tests/formularios.integration.test.ts` | comprovado por 11/11 + 10/10 | `04`, `08` |
| JSONB, revisão e snapshot | migrations `005`–`007`, adapter de formulários | testes de publicação e revisão | comprovado por integração 10/10 e consulta somente leitura | `03`, `04`, `05`, `06` |
| Publicação/despublicação | `updateFormStatus` e API de formulário | `tests/formularios.integration.test.ts` | comprovado por 10/10 | `05`, `06` |
| Projeção pública | `src/modules/instrumentos/server/public-form.ts`, `toPublicDefinition` | `tests/phase0.public-projection.characterization.test.ts` | passou no conjunto puro 31/31 | `01`, `02`, `07` |
| Avaliação transitória server-side | `src/modules/avaliacoes/**`, `/api/avaliacoes/[catalogKey]` | `tests/avaliacoes.test.ts`, integração de formulários | passou no conjunto puro 31/31 e cenário publicado de integração | `07` |
| Scoring de instrumentos | `src/modules/instrumentos/domain/scoring.ts`, fixtures oficiais | `npm run test:scoring`, `tests/instrumentos.definition.test.ts` | passou: 15/15 + conjunto puro 31/31 | `07` |
| Operação e deploy | `vercel.json`, `scripts/db-migrate.ts`, `.github/workflows/ci.yml`, `docs/backend-autenticacao.md` | `npm run build -- --webpack`, `npm run db:schema-check` | build e banco confirmados; CI no GitHub e Preview/Production ainda não observados | `09`, `11` |

## Classificação

- **Comprovado no código:** fonte encontrada na árvore atual.
- **Teste identificado:** existe cobertura potencial na árvore, mas a execução não foi confirmada.
- **Comprovado por teste:** o comando foi executado nesta fase e o resultado foi registrado.
- **Conceitual:** representação útil para o TCC, sem afirmar schema físico.
- **Pendente/não verificado:** depende de ambiente, acesso ou decisão adicional.

Esta matriz não autoriza mudanças clínicas, migrations remotas, persistência de respostas/resultados ou criação de microsserviços.
