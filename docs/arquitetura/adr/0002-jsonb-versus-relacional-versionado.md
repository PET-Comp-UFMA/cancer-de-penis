# ADR 0002 — JSONB versus modelo relacional versionado

- Status: aceito provisoriamente.
- Data/base: branch `feature/refatorarcodigoDDDhex`, commit `538306a`.

## Contexto

`app_private.admin_forms` armazena o rascunho em `definition jsonb` e o snapshot publicado em `published_definition jsonb`, com `revision`, `published_revision` e `published_at`. O formulário editado e a publicação são tratados como uma unidade. O plano também identifica um modelo conceitual alternativo com `form_versions`, `questions`, `alternatives` e `result_bands`.

## Comparação

| Opção | Benefícios | Custos/riscos |
|---|---|---|
| JSONB como agregado/documento | preserva o contrato atual; grava/ publica uma unidade; mudança pequena; snapshot simples e imutável por publicação | consultas internas e integridade de itens são menos granulares; histórico de versões não é uma coleção relacional |
| Relacional versionado (`form_versions`, `questions`, `alternatives`, `result_bands`) | histórico e auditoria detalhados; consultas independentes; FKs e constraints por item | migration e backfill complexos; risco de duas fontes de verdade; exige adapter/rollback e revalidação de RLS/snapshot |

## Decisão

Manter JSONB agora. Não criar migration, tabelas relacionais, tabela de respostas, resultados ou pacientes. O contrato de publicação e a privacidade atual permanecem a referência.

## Reabrir a decisão quando

Reavaliar se houver necessidade aprovada de histórico de publicações consultável, auditoria por pergunta/alternativa, consultas independentes em escala, integridade referencial que JSONB não atenda, requisitos de exportação/relatórios, ou exigência acadêmica/operacional de versionamento relacional. A reabertura deve incluir fonte de verdade única, backfill, RLS, snapshot imutável, rollback e testes de integração.

## Limite

Esta decisão é documental e não autoriza normalização em fases anteriores nem altera as migrations 001–007.
