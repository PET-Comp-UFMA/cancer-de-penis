# ADR 0001 — arquitetura modular DDD/hexagonal incremental

- Status: aceito como orientação para as fases seguintes.
- Data/base: branch `feature/refatorarcodigoDDDhex`, commit `538306a`.

## Contexto

O sistema já está organizado por capacidades, mas serviços e repositórios ainda misturam orquestração, SQL, transações e mapeamento. É necessário reduzir acoplamento sem trocar Next.js Pages Router, PostgreSQL, contratos HTTP ou regras clínicas.

## Decisão

Manter um monólito modular por capacidade, com bounded contexts pragmáticos (`auth`, `formularios`, `instrumentos` e capacidades públicas institucionais). O fluxo de execução desejado é:

`Pages/API/SSR → adapters de entrada → aplicação/casos de uso → domínio`.

Nos casos de uso, as dependências de saída apontam para ports definidos pela aplicação; os adapters PostgreSQL implementam esses ports:

```text
casos de uso ──dependem de──> ports de saída
                                  ^
                                  │ implementam
                                  │
                     adapters PostgreSQL/externos
```

O diagrama acima separa fluxo de execução de direção de dependências: o núcleo não importa o adapter concreto.

O domínio deve permanecer independente de Next, React, MUI, `pg`, SQL, cookies e HTTP. Ports devem ser interfaces pequenas de aplicação, sem `Pool`, `PoolClient`, SQL ou nomes de colunas. PostgreSQL implementa os adapters; Pages continuam entradas finas, responsáveis por protocolo, sessão, composição e resposta. A evolução será incremental, preservando rotas, APIs, cookies, CSRF, RLS, revisão, snapshot e contratos públicos.

## Consequências

Casos de uso e regras puras poderão ser testados sem framework ou banco. O custo é manter mapeadores explícitos e uma transição temporária entre serviços atuais e futuros ports. Não serão introduzidos ORM, microsserviços ou container global de injeção por esta decisão.

## Limite da decisão

Este ADR orienta fases posteriores; não implementa ports, use-cases, novo módulo, pool compartilhado, migração de arquivos ou alteração de produção na Fase 0.
 