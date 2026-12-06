# ADR 0007 — Autenticação como aplicação e adapters

## Contexto

Antes da Fase 5, `auth/application/service.ts` apenas reexportava funções de `auth/infrastructure/repository.ts`. O repository concentrava SQL, transações, locks, rate limit, regras de credenciais, sessão e operações administrativas.

## Decisão

- Casos de uso de login, troca de senha, provisionamento, reset e desativação ficam em `auth/application/use-cases/`.
- Cada caso de uso recebe um port estreito em `auth/application/ports/`.
- Sessão e revogação são expostas por um `SessionRepository` de aplicação, sem expor o adapter PostgreSQL aos guards.
- Comandos e resultados ficam em `auth/application/dto/` e não expõem SQL, `Pool`, `PoolClient`, Next ou HTTP.
- `auth/application/service.ts` passa a criar a aplicação a partir de dependências injetadas.
- `auth/server/service.ts` é o composition root: conecta os ports ao adapter PostgreSQL existente e preserva a fachada de compatibilidade consumida pelas rotas, guards, scripts e testes.
- SQL, transações, ordem dos locks, Argon2, rate limits, cookies, CSRF e protocolo HTTP permanecem nos adapters/servidor apropriados.
- Não foram alteradas migrations, tabelas, cookies, payloads, códigos HTTP, papéis ou limites de sessão.

## Consequências

A aplicação pode ser testada com fakes sem PostgreSQL, enquanto o adapter continua responsável pela atomicidade e pela segurança operacional. A divisão interna do adapter PostgreSQL pode ser feita posteriormente somente se houver benefício comprovado.

Nenhum provider externo de identidade ou microserviço foi introduzido.
