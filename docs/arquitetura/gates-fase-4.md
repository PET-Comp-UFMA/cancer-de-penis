# Gates da Fase 4 — Avaliação transitória server-side

## Escopo

- Branch: `feature/refatorarcodigoDDDhex`
- Base observada: `538306a`
- Endpoint novo: `POST /api/avaliacoes/[catalogKey]`.
- O cliente envia somente `publishedRevision` e pares `questionId`/`optionId`.
- O servidor relê o snapshot publicado, valida a versão, calcula em memória e não persiste respostas, score, identidade ou logs do payload.
- Nenhuma migration, tabela ou alteração de regra clínica foi criada.

## Resultado dos gates

| Gate | Comando | Resultado |
| --- | --- | --- |
| Typecheck | `npm.cmd run typecheck` | PASSOU, exit code 0. |
| Lint | `npm.cmd run lint` | PASSOU, exit code 0; 0 erros e 1 warning preexistente em `src/shared/components/Header.tsx:44`. |
| Avaliação unitária | `node_modules/.bin/tsx.cmd --test tests/avaliacoes.test.ts` | PASSOU: 4 testes, 4 pass, 0 fail; inclui invalidação de resposta tardia após saída ou cancelamento lógico do envio. |
| Scoring | `npm.cmd run test:scoring` | PASSOU: 15 testes, 15 pass, 0 fail. |
| Autenticação acumulada | `npm.cmd run test:auth` | PASSOU: 11 testes, 11 pass, 0 fail, com PostgreSQL temporário. Executado no fechamento porque a branch também contém a Fase 1. |
| Regressão pura/caracterização | `node_modules/.bin/tsx.cmd --test tests/formularios.application.test.ts tests/formularios.definition.test.ts tests/instrumentos.definition.test.ts tests/phase0.public-projection.characterization.test.ts` | PASSOU: 20 testes, 20 pass, 0 fail. |
| Integração | `node_modules/.bin/tsx.cmd --test tests/formularios.integration.test.ts` | PASSOU com PostgreSQL local temporário e permissão local: 10 testes, 10 pass, 0 fail. Inclui o endpoint de avaliação. |
| Build padrão | `npm.cmd run build` | FALHOU no Turbopack ao ler `src/pages/tela-avaliacao/[catalogKey]/formulario.tsx`: o processo filho do Node encerrou antes da conexão; o TypeScript concluiu. |
| Build validado | `npm.cmd run build -- --webpack` | PASSOU com permissão local elevada: compilação, páginas e traces concluídos; a rota nova foi incluída. |
| Revisão independente | Astra | APROVADA após correção de Strict Mode, navegação cancelada, invalidação de respostas tardias e bloqueio dos rádios. |
| Diferenças | `git diff --check` | PASSOU; apenas avisos de conversão LF/CRLF em arquivos já modificados. |

## Fronteiras e privacidade

- `avaliacoes/domain` e `application` não importam Next, React, MUI, `pg`, HTTP ou infraestrutura concreta.
- `PublishedEvaluationSnapshotReader` é o port de leitura; a composição PostgreSQL está isolada em `avaliacoes/server/service.ts`.
- Pesos e faixas usados no cálculo vêm do snapshot publicado relido pelo servidor.
- Campos `score`, pesos ou faixas enviados adicionalmente pelo cliente não são usados.
- Respostas não são escritas em banco, logs, analytics, URL, `localStorage` ou `sessionStorage`.
- Enquanto a avaliação está em trânsito, os controles da tela ficam bloqueados; saída, desmontagem ou invalidação da requisição impede efeitos tardios de publicar resultado ou redirecionar.
- O resultado é colocado no contexto React em memória e consumido uma única vez.
- Revisão divergente retorna conflito; formulário despublicado retorna 404; respostas inválidas não são ecoadas.
- A concorrência do envio é coberta pelo controlador puro; a interação completa React/MUI ainda não tem teste de navegador nesta fase.

## Limitações

- O build padrão do Turbopack continua falhando ao criar o processo filho que lê a página de formulário neste ambiente; o build webpack passou.
- Não foi executado Playwright/smoke browser nesta fase.
- `test:auth` foi executado no fechamento acumulado; a interação visual completa ainda não tem smoke browser nesta fase.
