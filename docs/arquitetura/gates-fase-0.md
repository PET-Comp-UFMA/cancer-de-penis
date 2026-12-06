# Gates da Fase 0

Data da verificação: 09/11/2026  
Branch observada: `feature/refatorarcodigoDDDhex`  
Commit observado: `538306a1047330776d1d8d6ff4d0b029c172d4ef` (`538306a`)

Este registro descreve somente comandos executados nesta verificação. A execução do agente e o resultado de cada comando são coisas distintas; nenhum teste foi considerado aprovado sem código de saída e saída compatíveis.

## Resultado dos gates

| Gate | Comando exato | Resultado | Erro/resumo | Artefato gerado |
|---|---|---|---|---|
| Lint | `npm.cmd run lint` | Passou | Código de saída 0. 1 aviso existente sobre `<img>` em `src/shared/components/Header.tsx:44` (`@next/next/no-img-element`); 0 erros. | Não observado. |
| Typecheck | `npm.cmd run typecheck` | Passou | Código de saída 0; `tsc --noEmit` não reportou erros. | `tsconfig.tsbuildinfo` está presente após a execução. |
| Build | `npm.cmd run build` | Passou | Código de saída 0. Next.js 16.3.5 compilou, gerou as páginas estáticas e finalizou a otimização. | `.next` está presente após a execução. |
| Testes direcionados | `node_modules/.bin/tsx.cmd --test tests/phase0.public-projection.characterization.test.ts tests/formularios.definition.test.ts tests/instrumentos.definition.test.ts tests/scoring.test.ts` | Falhou antes de executar os testes | Node.js 24.14.1 encerrou com `SystemError [ERR_SYSTEM_ERROR]`: `uv_os_get_passwd returned ENOMEM (not enough memory)` em `tsx/dist/temporary-directory-BDDVQOvU.mjs`. Não há evidência de casos de teste executados. | Não observado. |
| Scoring pelo script | `npm.cmd run test:scoring` | Falhou antes de executar o teste | Mesmo erro de ambiente do `tsx`: `uv_os_get_passwd returned ENOMEM (not enough memory)`, Node.js 24.14.1. | Não observado. |

## Verificações não executadas

- `npm.cmd run test:auth`: não executado; depende de PostgreSQL temporário/configuração de banco e não era necessário para os gates direcionados desta verificação.
- `npm.cmd run test:auth:browser`: não executado; depende de servidor/ambiente de navegador e não era necessário para os gates direcionados.
- `formularios.integration`: não executado; não foi iniciado servidor nem configurado um ambiente de integração com banco.
- Browser/homologação manual: não executado.

## Limitações e leitura honesta

- Lint, typecheck e build passaram neste checkout, mas o aviso de lint continua registrado.
- Os testes direcionados e o script `test:scoring` permanecem sem resultado funcional: o processo falhou no bootstrap do `tsx` por falta de memória reportada pelo sistema operacional (`ENOMEM`). Isso não comprova aprovação nem reprovação das asserções dos testes.
- O build cria ou atualiza artefatos locais como `.next`; `tsconfig.tsbuildinfo` também foi observado. Eles não foram removidos nem foi feita limpeza ampla.
- A árvore já tinha alterações fora deste registro antes da verificação (`README.md`, documentos de requisitos/testes/status e o teste de caracterização); elas não foram editadas por esta tarefa.

## Revalidação após revisão independente

Após a revisão dos artefatos, o teste de caracterização foi ajustado para comparar o contrato público completo. A revalidação confirmou:

| Comando | Resultado |
|---|---|
| `git diff --check` | Passou, sem saída. |
| `npm.cmd run lint` | Passou, com o mesmo aviso preexistente de `<img>` em `Header.tsx:44`. |
| `npm.cmd run typecheck` | Passou, código de saída 0. |
| `node_modules/.bin/tsx.cmd --test tests/phase0.public-projection.characterization.test.ts` | Falhou antes dos testes pelo mesmo `uv_os_get_passwd returned ENOMEM` no bootstrap do `tsx`; nenhum caso foi executado. |

O build não foi repetido nesta revalidação porque a revisão alterou apenas documentação e o teste, sem código consumido pela compilação Next; o resultado do build da rodada anterior permanece registrado acima.
