# ADR 0005 — Casos de uso e DTOs de formulários

## Status

Aceita para a Fase 3.

## Decisão

Os comandos administrativos de formulários passam a ser representados por DTOs explícitos e executados por casos de uso em `application/use-cases/form-commands.ts`. A fachada em `application/service.ts` compõe os casos de uso, mantém as assinaturas existentes e converte resultados por mapeadores administrativos e públicos.

A validação estrutural de `FormDefinition`, `FormDefinitionError` e `emptyFormDefinition` pertence ao domínio, em `domain/definition.ts`. Os símbolos continuam reexportados pela fachada para preservar scripts e testes existentes.

## Limites

Esta fase não altera rotas, JSON HTTP, códigos de erro, autenticação, RLS, SQL, snapshots, revisão, slug ou regras clínicas. O `FormRepository` continua sendo o port para persistência; transações, RLS, snapshots, revisão e slugs permanecem no adapter de infraestrutura.

As respostas administrativas e públicas têm projeções próprias, mas preservam exatamente os campos expostos atualmente. Listagens e leitura pública continuam delegadas ao repository/reader pelos mesmos contratos.

Não fazem parte desta decisão mudanças de banco, novas dependências, alteração de portas, handlers ou do serviço server.
