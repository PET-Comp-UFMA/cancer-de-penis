# Gates da Fase 5 — Autenticação como aplicação e adapters

## Escopo

- Branch: `feature/refatorarcodigoDDDhex`
- Base observada: `538306a`
- Casos de uso extraídos: login, troca de senha, provisionamento, reset e desativação.
- Ports estreitos, incluindo sessão/revogação, e DTOs sem dependência de Next, React, MUI, `pg`, SQL, cookies ou HTTP.
- Composition root server-side em `src/modules/auth/server/service.ts`.
- Nenhuma migration, tabela, rota pública, cookie ou regra de sessão foi alterada.

## Resultado dos gates

| Gate | Comando | Resultado |
| --- | --- | --- |
| Typecheck | `npm.cmd run typecheck` | PASSOU, exit code 0. |
| Lint | `npm.cmd run lint` | PASSOU, 0 erros e 1 warning preexistente em `src/shared/components/Header.tsx:44`. |
| Casos de uso com fakes | `node_modules/.bin/tsx.cmd --test tests/auth.application.test.ts` | PASSOU: 6 testes, 6 pass, 0 fail. |
| Autenticação integrada | `npm.cmd run test:auth` | PASSOU: 11 testes, 11 pass, 0 fail, com PostgreSQL temporário. |
| Navegador | `npm.cmd run test:auth:browser` | PASSOU: 1 fluxo, incluindo login temporário, troca obrigatória, logout e layout móvel. |
| Integração de formulários | `node_modules/.bin/tsx.cmd --test tests/formularios.integration.test.ts` | PASSOU: 10 testes, 10 pass, 0 fail. |
| Pool compatível | `node_modules/.bin/tsx.cmd --test tests/postgres-pool.compatibility.test.ts` | PASSOU: 1 teste, 1 pass, 0 fail. |
| Build validado | `npm.cmd run build -- --webpack` | PASSOU; rotas de autenticação e avaliação incluídas. |
| Build padrão | `npm.cmd run build` | FALHOU no Turbopack ao criar o processo Node filho que lê `src/pages/tela-avaliacao/[catalogKey]/formulario.tsx`; o TypeScript concluiu. |
| Diferenças | `git diff --check` | PASSOU; apenas avisos de conversão LF/CRLF. |

## Fronteiras preservadas

- O domínio e a aplicação não importam Next, React, MUI, `pg`, SQL ou HTTP.
- O adapter PostgreSQL continua responsável por Argon2, rate limit, transações e locks.
- Cookies, CSRF, origem, status HTTP e payloads externos permanecem nos handlers/servidor.
- Sessões, revogação, expiração, credenciais temporárias e papéis mantêm os contratos existentes.
- Não foram criados microserviços, migrations ou tabelas novas.

## Limitações

- A implementação interna do adapter PostgreSQL ainda concentra várias operações; a divisão física por adapter só deve ocorrer se trouxer benefício comprovado.
- O build Turbopack continua limitado neste ambiente; o build Webpack passou.
- A suíte de navegador cobriu o fluxo de autenticação, mas não a operação interativa dos comandos CLI de reset/desativação.
