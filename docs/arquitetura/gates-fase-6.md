# Gates da Fase 6 — Decisão sobre histórico e normalização

## Escopo

- Branch: `feature/refatorarcodigoDDDhex`.
- Base observada: `538306a`.
- Fase executada como decisão arquitetural, sem migration relacional.
- Banco local observado no pgAdmin revisado somente para identificar se correspondia ao banco do projeto.

## Resultado

| Gate | Evidência | Resultado |
| --- | --- | --- |
| Plano da fase | `docs/auditoria/plano-refatoracao-ddd-hexagonal.md` | A normalização é condicional e depende de aprovação/requisito comprovado. |
| Modelo atual | Migrations `001`–`007` e adapter de formulários | `app_private.admin_forms` usa `definition`/`published_definition` JSONB, revisão e snapshot publicado. |
| Decisão arquitetural | `docs/arquitetura/adr/0002-jsonb-versus-relacional-versionado.md` e ADR 0008 | Manter JSONB; não criar modelo relacional versionado agora. |
| PgAdmin | `testdb` no PostgreSQL 18 | Mostrou apenas `public` com tabelas de cursos/autores; não corresponde ao schema `app_private` esperado pelo projeto. |
| Alteração no banco | Inspeção visual e consulta somente leitura | Nenhuma migration, DDL ou DML executada. |
| Migration relacional | Diff da branch | Não criada. |

## Decisão registrada

A Fase 6 foi encerrada sem normalização. O banco `testdb` não deve ser usado como base do projeto até que sua identidade seja confirmada. A divergência encontrada é uma questão de conexão/identificação ou de aplicação das migrations, e não uma justificativa para introduzir duas fontes de verdade.

O banco correto deverá ser confirmado antes de qualquer operação de migration, verificando de forma somente leitura `current_database()`, `current_user`, `app_private.schema_migrations`, `app_private.admin_users`, `app_private.admin_sessions`, `app_private.auth_rate_limits` e `app_private.admin_forms`. Essa verificação ainda não foi concluída contra o banco configurado: a tentativa local de `db:check` reportada pelo explorer falhou com `ENOTFOUND`.

## Fronteiras preservadas

- Não foram criadas tabelas de versões, perguntas, alternativas, faixas, pacientes, respostas ou resultados individuais.
- Não foram reescritas as migrations existentes.
- O snapshot publicado continua sendo o contrato de leitura pública.
- A privacidade atual continua impedindo persistência de respostas e resultados individuais.
- Nenhum segredo ou valor de credencial foi incluído nesta documentação.

## Verificação

Esta fase alterou somente documentação. Foi executado `git diff --check`, sem erros; os avisos de conversão LF/CRLF pertencem a arquivos já modificados na branch. As verificações de código da Fase 5 permanecem registradas em `gates-fase-5.md` e não foram repetidas porque nenhum arquivo de aplicação, teste ou migration foi alterado nesta fase.

## Limitações e próximo gate

O próximo passo é confirmar, em modo somente leitura, a conexão real usada pelo projeto e comparar as migrations aplicadas com `db/migrations`. Só depois dessa confirmação será seguro testar o fluxo no pgAdmin. A Fase 7 pode consolidar documentação, diagramas, CI e evidências de operação sem alterar o modelo de dados.

