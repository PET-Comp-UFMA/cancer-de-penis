# ADR 0008 — Fase 6: manter JSONB e adiar normalização

- Status: aceito para a branch atual.
- Data: 2026-11-11.
- Base: branch `feature/refatorarcodigoDDDhex`, commit `538306a`.
- Complementa: [ADR 0002 — JSONB versus modelo relacional versionado](0002-jsonb-versus-relacional-versionado.md).

## Contexto

A Fase 6 do plano de refatoração só autoriza uma modelagem relacional versionada se existir requisito aprovado de histórico consultável, auditoria detalhada, consultas independentes, relatórios/exportação ou integridade referencial que o JSONB não atenda.

O código e as migrations atuais usam `app_private.admin_forms` como agregado persistido. O rascunho fica em `definition jsonb`; a publicação copia o snapshot para `published_definition jsonb`; `revision`, `published_revision` e `published_at` sustentam concorrência e leitura pública do snapshot. O desenho mantém uma unidade de publicação e não persiste respostas, pacientes ou resultados individuais.

O modelo relacional discutido no plano — `form_versions`, `questions`, `alternatives` e `result_bands` — traria consultas e integridade mais granulares, mas também exigiria uma fonte única de verdade, backfill, preservação do snapshot, revalidação de RLS, rollback e uma nova superfície de integração.

## Evidência do banco observado

O banco aberto no pgAdmin foi identificado visualmente como `testdb`, no PostgreSQL 18, com o usuário `postgres`. O navegador de objetos mostrou somente o schema `public` e as tabelas `authors`, `courses`, `tutorial_courses`, `tutorial_details` e `tutorials`.

Esse banco não foi identificado como o banco do projeto. A configuração local, examinada apenas por metadados e sem reproduzir credenciais, aponta para um banco `postgres` em um pooler do projeto. O código espera o schema privado `app_private`, incluindo `schema_migrations`, `admin_users`, `admin_sessions`, `auth_rate_limits` e `admin_forms`.

A consulta feita no pgAdmin foi somente de leitura. Nenhuma migration, DDL, DML ou alteração de conexão foi executada. A diferença observada deve ser tratada como identificação/conexão a confirmar, não como motivo para criar tabelas novas.

## Decisão

1. Manter o modelo JSONB e as migrations existentes como fonte de evolução do schema.
2. Não criar, nesta fase, `form_versions`, `questions`, `alternatives`, `result_bands` nem tabelas de pacientes, respostas ou resultados individuais.
3. Não apontar a aplicação para `testdb` sem confirmar que ele é o banco do projeto e sem revisar o plano de aplicação das migrations.
4. Preservar o contrato de publicação, o snapshot publicado, o RLS e os adapters atuais.
5. Reabrir esta decisão somente após requisito aprovado e evidência no banco correto.

## Critérios para reabrir

A decisão pode ser reavaliada quando houver pelo menos um requisito aprovado para:

- histórico de publicações consultável;
- auditoria por pergunta ou alternativa;
- consultas independentes, relatórios ou exportações que o JSONB não atenda;
- integridade referencial fina indispensável;
- exigência acadêmica ou operacional que justifique o custo adicional.

Qualquer reabertura deverá definir uma fonte única de verdade, estratégia de backfill, preservação do snapshot imutável, políticas de RLS, rollback e testes de integração em banco confirmado.

## Consequências

Como benefício, a aplicação continua coerente com as rotas e o contrato atuais, sem duplicar dados nem criar uma migration irreversível por aparência acadêmica. Como custo, consultas analíticas e histórico granular continuam limitados pelo documento JSONB e poderão exigir uma decisão futura.

