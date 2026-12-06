# Matriz de rastreabilidade — Fase 0

Legenda: **código** = confirmado por fonte local; **histórico** = registrado em auditoria/status; **futuro** = proposta/lacuna, não implementado como contrato nesta fase.

| Requisito/contrato | Evidência (arquivo/símbolo) | Teste existente | Estado e próxima fase |
|---|---|---|---|
| Rotas Pages públicas e administrativas | `src/pages/**`; `getPublicFormPageProps`; `requireAdminPage` | testes de browser de auth; não há smoke público completo | **código**; smoke/E2E e preservação em Fases 1/2 |
| APIs de formulários e auth | `src/pages/api/**`; handlers de `auth`/`formularios` | `tests/auth.integration.test.ts`, `tests/formularios.integration.test.ts` | **código**; cobertura de contratos HTTP nas fases de adapters/casos de uso |
| Auth, cookies e CSRF | `src/modules/auth/server/cookies.ts`, `guards.ts`, `page-auth.ts` | testes de auth existentes | **código**; manter em refatoração de auth |
| Ownership e RLS | `formularios/infrastructure/repository.ts`; `db/migrations/002–007.sql` | integração de formulários/auth | **código**, aplicação no ambiente pode divergir; validar banco/segurança nas fases de infraestrutura e adapters |
| Publicação, revisão e snapshot | `updateFormStatus`, `updateOwnedDefinition`; migrations `005`, `006` | `tests/formularios.integration.test.ts` | **código**; preservar e extrair casos de uso na Fase 3 |
| Projeção pública sem campos editoriais | `toPublicDefinition` em `src/modules/instrumentos/domain/form-definitions.ts` | `tests/phase0.public-projection.characterization.test.ts` | **código caracterizado nesta fase**; manter contrato nas Fases 2/3 |
| IDs, labels, pesos e bandas | `toPublicDefinition`; tipos em `formularios/domain/types.ts` | `tests/instrumentos.definition.test.ts`, teste de Fase 0 | **código**; não alterar scoring clínico |
| Scoring atual | `src/modules/instrumentos/domain/scoring.ts` | `tests/scoring.test.ts`, `tests/instrumentos.definition.test.ts` | **código**; fluxo server-side é futuro da Fase 4 |
| Privacidade: sem respostas/resultados/pacientes persistidos | `FormQuestionnaire.tsx`; migrations sem tabelas individuais | cobertura parcial em testes de definição/instrumentos | **código/histórico**; teste de privacidade e avaliação server-side na Fase 4 |
| Regras clínicas PENRISK/QUALIPEN | `scripts/instrumentos-oficiais.ts`; status histórico | testes de instrumentos existentes | **histórico + código parcial**; fonte oficial/reconciliação antes de mudanças clínicas |
| Arquitetura modular/DDD/hexagonal | `src/modules/**`; ADR 0001; acoplamentos listados no inventário | testes unitários de domínio existentes | **histórico/futuro**; ports na Fase 2 e casos de uso na Fase 3, somente quando autorizados |
| JSONB e modelo relacional alternativo | migrations `005–006`; ADR 0002 | integração de formulários | **código + decisão documental**; reabrir apenas com critérios do ADR |

Esta matriz não transforma lacunas em aceite. “Confirmado por código” descreve o estado observado, não a execução de gates ou a validação de um ambiente remoto.
