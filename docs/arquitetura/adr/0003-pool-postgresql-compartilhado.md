# ADR 0003 - Pool PostgreSQL compartilhado

## Status

Aceito para a Fase 1.

## Decisao

A implementacao unica de `getPool` e `closePool` foi extraida para `src/shared/infrastructure/postgres/pool.ts`. O modulo compartilhado depende somente de `pg`, `process.env` e APIs nativas. A implementacao mantem inicializacao lazy, singleton por processo e a possibilidade de encerrar e recriar o pool.

`src/modules/auth/infrastructure/db.ts` permanece como fachada temporaria de compatibilidade e reexporta as mesmas referencias. Auth, formularios e o endpoint de keepalive importam diretamente o modulo compartilhado.

## Configuracao preservada

Foram preservados os erros `DATABASE_URL_REQUIRED`, `INVALID_DATABASE_URL` e `DATABASE_TLS_REQUIRED`; os protocolos `postgres:` e `postgresql:`; a remocao de `sslmode`, `sslcert`, `sslkey`, `sslrootcert` e `uselibpqcompat`; a exigencia de TLS fora de `localhost`, `127.0.0.1` e `[::1]`; `DATABASE_SSL` e `DATABASE_CA`; verificacao TLS com `rejectUnauthorized` e CA; limites `max: 5`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 10000` e `statement_timeout: 15000`; e o listener generico de erro.

## Fora do escopo

Esta decisao nao valida banco remoto, nao altera contratos HTTP, autenticacao, cookies, RLS, SQL ou imports de `PoolClient`. Ports, `FormRepository`, container de DI, alteracoes de dominio e qualquer outra mudanca prevista para a Fase 2 permanecem explicitamente fora deste trabalho.
