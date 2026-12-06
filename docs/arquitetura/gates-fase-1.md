# Gates da Fase 1 — pool compartilhado

**Data da verificação:** 09/11/2026  
**Branch:** `feature/refatorarcodigoDDDhex`  
**Commit verificado:** `538306a`  

## Escopo

Verificação do checkout atual para a Fase 1, que extrai o pool para `src/shared/infrastructure/postgres/pool.ts`, atualiza auth, formulários e keepalive e mantém `src/modules/auth/infrastructure/db.ts` como fachada. Não foram aplicadas migrations, consultado banco remoto, alterados contratos HTTP ou regras clínicas.

O checkout já continha alterações locais e arquivos não rastreados antes da verificação. Eles foram preservados; este documento é o único arquivo criado nesta tarefa.

## Resultados

| Comando | Resultado | Limitação | Artefato/saída relevante |
|---|---|---|---|
| `git diff --check` | PASS, código `0` | Avisos de conversão LF para CRLF em quatro arquivos modificados | Nenhum arquivo criado |
| `npm.cmd run lint` | PASS, código `0` | 1 warning `@next/next/no-img-element` em `src/shared/components/Header.tsx:44:13`; nenhum erro | Nenhum arquivo relevante |
| `npm.cmd run typecheck` | PASS, código `0` | Nenhuma | Nenhum arquivo relevante |
| `npm.cmd run build` | PASS, código `0` | Nenhuma | `.next/` foi gerado; `.next/tsconfig.tsbuildinfo` não foi encontrado |
| `node_modules/.bin/tsx.cmd --test tests/postgres-pool.compatibility.test.ts` | NÃO EXECUTADO, código `1` | Bootstrap do `tsx` falhou antes de carregar os casos por `SystemError: uv_os_get_passwd returned ENOMEM (not enough memory)` | Node.js `v24.14.1`; nenhum caso executou |
| `npm.cmd run test:auth` | NÃO EXECUTADO, código `1` | Bootstrap do `tsx` falhou antes de carregar os casos pelo mesmo `ENOMEM` | Nenhum caso executou |
| `node_modules/.bin/tsx.cmd --test tests/formularios.integration.test.ts` | NÃO EXECUTADO, código `1` | Bootstrap do `tsx` falhou antes de carregar os casos pelo mesmo `ENOMEM` | Nenhum caso executou |
| `npm.cmd run test:auth:browser` | NÃO EXECUTADO | Pré-requisitos do browser não foram verificados nesta execução; o teste pode usar `AUTH_BROWSER_CHANNEL` ou `msedge`, e não foi instalado/baixado nenhum navegador | Script disponível: `tsx --test tests/auth.browser.test.ts` |

### Saída comum dos testes `tsx`

Os três comandos que dependem de `tsx` terminaram com:

```text
SystemError [ERR_SYSTEM_ERROR]: A system error occurred: uv_os_get_passwd returned ENOMEM (not enough memory)
code: 'ERR_SYSTEM_ERROR'
syscall: 'uv_os_get_passwd'
```

Esse erro ocorreu no módulo `tsx/dist/temporary-directory-BDDVQOvU.mjs`, antes da execução de qualquer teste. Portanto, não há evidência de aprovação ou reprovação dos casos de compatibilidade, autenticação ou formulários.

## Testes não executados

- `tests/postgres-pool.compatibility.test.ts`: bloqueado por `ENOMEM` no bootstrap do `tsx`.
- `tests/auth.integration.test.ts`, via `npm.cmd run test:auth`: bloqueado por `ENOMEM` no bootstrap do `tsx`.
- `tests/formularios.integration.test.ts`: bloqueado por `ENOMEM` no bootstrap do `tsx`.
- `npm.cmd run test:auth:browser`: não executado porque os pré-requisitos do ambiente browser não foram verificados; não foi instalado nenhum navegador.

## Conclusão

Os gates estáticos e o build passaram com código de saída `0`. A rodada inicial dos testes automatizados foi bloqueada pelo ambiente; a revalidação funcional autorizada está registrada abaixo. O teste browser continua pendente.

## Revalidação funcional autorizada — 11/11/2026

A tentativa inicial dentro do sandbox falhou ao conectar ao PostgreSQL temporário (`EACCES` em `127.0.0.1`). Com execução autorizada para permitir somente essa comunicação local, os testes foram repetidos:

| Comando | Resultado | Evidência |
|---|---|---|
| `npm.cmd run test:auth` | PASS | 11 testes aprovados, 0 falhas. |
| `node_modules/.bin/tsx.cmd --test tests/formularios.integration.test.ts` | PASS | 9 testes aprovados, 0 falhas; ownership, RLS, publicação, revisão e snapshot cobertos. |
| `node_modules/.bin/tsx.cmd --test tests/postgres-pool.compatibility.test.ts` | PASS | 1 teste aprovado; fachada e módulo shared exportam as mesmas referências. |
| `node_modules/.bin/tsx.cmd --test tests/phase0.public-projection.characterization.test.ts tests/formularios.definition.test.ts tests/instrumentos.definition.test.ts tests/scoring.test.ts` | PASS | 31 testes aprovados, 0 falhas. |

Nenhuma migration foi aplicada e nenhum banco remoto foi consultado. O teste browser continua pendente porque os pré-requisitos do navegador não foram verificados nem instalados.

Com a revalidação autorizada, os fluxos automatizados de auth, formulários e compatibilidade do pool passaram. A validação browser permanece uma limitação separada.
