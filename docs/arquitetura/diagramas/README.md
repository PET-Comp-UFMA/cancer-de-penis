# Diagramas arquiteturais — Fase 7

Esta pasta contém as fontes Mermaid dos diagramas de evidência da arquitetura atual do projeto `cancer-de-penis`.

Mermaid é a ferramenta de representação. A notação foi escolhida por finalidade: C4 para contexto e containers, UML 2.x para domínio, estados, sequências e implantação, e ER para o schema físico. Um bloco `flowchart` não é tratado como UML formal apenas por ser desenhado em Mermaid.

## Como ler

- **Comprovado no código:** derivado da árvore atual, APIs, módulos, migrations ou scripts.
- **Comprovado por teste:** o fluxo também possui teste direcionado ou de integração indicado na documentação.
- **Conceitual:** representa o domínio desejado para apresentação do TCC; não deve ser confundido com tabelas físicas.
- **Pendente/não verificado:** aparece com ressalva no próprio diagrama ou no índice da Fase 7.

## Catálogo

| Arquivo | Diagrama | Evidência principal | Classificação |
|---|---|---|---|
| `01-contexto-componentes.mmd` | Contexto C4 do sistema | pessoas, sistema e PostgreSQL/Supabase | AS-IS; comprovado no código/configuração |
| `02-dependencias-modulos.mmd` | Visão de componentes/dependências | composition roots, ports e adapters | AS-IS; Mermaid como representação de dependências |
| `03-er-conceitual.mmd` | Classes conceituais do domínio | ADRs 0001/0002 e modelo alvo | TO-BE/conceitual; não é schema físico |
| `04-er-fisico-atual.mmd` | ER físico PostgreSQL | `db/migrations/001`–`007`, `scripts/db-migrate.ts` | AS-IS local; banco remoto não verificado |
| `05-estado-publicacao.mmd` | Máquina de estados UML | `formularios/infrastructure/repository.ts` | AS-IS; status, revisão e snapshot |
| `06-sequencia-publicacao.mmd` | Sequência UML de publicação | API, caso de uso e adapter | AS-IS; coberta por integração de formulários |
| `07-sequencia-avaliacao-server-side.mmd` | Sequência UML de avaliação transitória | módulo `avaliacoes`, API e testes | AS-IS; cenário publicado coberto por integração |
| `08-sequencia-autenticacao.mmd` | Sequência UML de autenticação | módulo `auth`, migrations e testes | AS-IS; integração e browser executados |
| `09-operacao-deploy.mmd` | Visão UML de implantação | `vercel.json`, pool e configuração | AS-IS local; vínculo externo não verificado |
| `10-containers-c4.mmd` | Containers C4 | navegador, Next.js e PostgreSQL | AS-IS; monólito modular, não microsserviços |
| `11-pipeline-entrega-operacao.mmd` | Pipeline e rotinas operacionais | `.github/workflows/ci.yml`, scripts e Vercel | CI versionado localmente; Vercel externo pendente |
| `12-sequencia-edicao.mmd` | Sequência UML de edição | API, caso de uso, RLS e JSONB | AS-IS; revisão otimista |

## Limites importantes

O modelo conceitual não afirma que existem tabelas `form_versions`, `questions`, `alternatives` ou `result_bands`. O ER físico é um recorte das migrations locais e do ledger criado por `scripts/db-migrate.ts`; mantém JSONB em `app_private.admin_forms`. Não há tabelas de pacientes, respostas ou resultados individuais.

## Convenções de leitura

- `AS-IS`: comportamento observado no código, configuração, migration ou teste local.
- `TO-BE/conceitual`: modelo de domínio ou arquitetura pretendida; não afirma implementação.
- `C4`: contexto e containers do sistema; módulos dentro do mesmo processo não são microsserviços.
- `UML`: classes, estados, sequências e implantação, com estereótipos explícitos quando necessário.
- `ER`: representação do banco físico, com PK/FK/UK e tipos PostgreSQL.
- Linha contínua indica chamada, composição ou persistência conforme a legenda do diagrama; linha tracejada indica dependência, implementação ou integração ainda não verificada.

A revisão de notação e os critérios de aceite estão em [revisao-notacao-diagramas.md](../revisao-notacao-diagramas.md).

## Regeneração das imagens

As imagens ficam em [`png/`](./png/). Para regenerá-las a partir das fontes revisadas, use `npm run docs:diagrams:png`; o script usa o Mermaid CLI de forma temporária e não adiciona essa ferramenta às dependências do projeto.

PENRISK e QUALIPEN aparecem apenas como instrumentos existentes no código. Estes diagramas não validam nem alteram perguntas, pesos, faixas, pontos de corte ou interpretações clínicas.
