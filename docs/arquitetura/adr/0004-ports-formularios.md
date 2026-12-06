# ADR 0004 — Ports e composição server-side de formulários

## Status

Aceito para a Fase 2.

## Contexto

O serviço de aplicação de formulários validava entradas e, no mesmo módulo, importava diretamente o repositório PostgreSQL. Isso dificultava testar a orquestração sem banco e mantinha a direção da dependência voltada para a infraestrutura.

## Decisão

Criamos os ports `FormRepository` e `PublishedFormReader` em `application/ports`, usando somente tipos do domínio. `createFormApplication` recebe essas dependências e concentra a validação de entrada e a composição dos métodos de aplicação.

O módulo `server/service.ts` é a composition root/fachada temporária: compõe a aplicação com os adapters PostgreSQL e reexporta os métodos usados por APIs e SSR. O repositório mantém suas funções concretas e SQL existentes; os adapters apenas delegam a elas para preservar scripts e compatibilidade de imports.

## Consequências

As APIs e o SSR passam a depender da fachada server-side, enquanto os testes unitários podem usar fakes dos ports sem banco. URLs, payloads, autenticação, pool e SQL permanecem inalterados.

Esta decisão é incremental. A Fase 3 — separar casos de uso e consolidar invariantes — não faz parte desta alteração; também não foram introduzidas container global de DI, entidades novas ou alterações de banco.
