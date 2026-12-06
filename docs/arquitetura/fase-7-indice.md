# Fase 7 — catálogo de evidências e diagramas

## Escopo

Esta entrega consolida a arquitetura observada na branch `feature/refatorarcodigoDDDhex`, com base revisada em `538306a`. O foco principal é produzir diagramas Mermaid legíveis para o TCC e registrar quais afirmações são comprovadas pelo código, pelos testes, pelas migrations locais ou ainda dependem de verificação externa.

Os diagramas são documentação derivada. Eles não alteram rotas, regras clínicas, banco, autenticação ou identidade visual. A revisão de notação adota C4 para contexto/containers, UML 2.x para comportamento e implantação, e ER para o banco físico; Mermaid é somente a forma de publicação dos desenhos.

## Catálogo local

| Arquivo | Conteúdo | Estado |
|---|---|---|
| [01-contexto-componentes.mmd](./diagramas/01-contexto-componentes.mmd) | contexto C4 do sistema | AS-IS |
| [02-dependencias-modulos.mmd](./diagramas/02-dependencias-modulos.mmd) | componentes/dependências do monólito | AS-IS |
| [03-er-conceitual.mmd](./diagramas/03-er-conceitual.mmd) | classes conceituais e agregados | TO-BE/conceitual |
| [04-er-fisico-atual.mmd](./diagramas/04-er-fisico-atual.mmd) | tabelas e JSONB das migrations locais | AS-IS local |
| [05-estado-publicacao.mmd](./diagramas/05-estado-publicacao.mmd) | máquina de estados de publicação | UML/AS-IS |
| [06-sequencia-publicacao.mmd](./diagramas/06-sequencia-publicacao.mmd) | publicação e revisão concorrente | UML/AS-IS |
| [07-sequencia-avaliacao-server-side.mmd](./diagramas/07-sequencia-avaliacao-server-side.mmd) | leitura do snapshot e cálculo transitório | UML/AS-IS; integração publicada executada |
| [08-sequencia-autenticacao.mmd](./diagramas/08-sequencia-autenticacao.mmd) | login, sessão, rate limit e CSRF | UML/AS-IS; integração e browser executados |
| [09-operacao-deploy.mmd](./diagramas/09-operacao-deploy.mmd) | nós, artefatos e comunicação de runtime | UML/AS-IS local |
| [10-containers-c4.mmd](./diagramas/10-containers-c4.mmd) | containers de execução | C4/AS-IS |
| [11-pipeline-entrega-operacao.mmd](./diagramas/11-pipeline-entrega-operacao.mmd) | CI, entrega e rotinas administrativas | AS-IS local + integração externa pendente |
| [12-sequencia-edicao.mmd](./diagramas/12-sequencia-edicao.mmd) | edição, RLS e revisão otimista | UML/AS-IS |

O catálogo completo e os limites de interpretação estão em [diagramas/README.md](./diagramas/README.md).

## Publicação no Mermaid Chart

Os doze códigos foram validados/renderizados pelo plugin Mermaid Chart. O plano da conta permitiu salvar três diagramas editáveis; as fontes `.mmd` e os PNGs exportados foram reunidos no Drive.

Diagramas salvos no Mermaid Chart:

1. [Contexto e componentes](https://mermaid.ai/app/projects/a43cfd20-b353-46cd-b5cc-05485310753a/diagrams/63ae9e7d-5537-4b44-9fae-2da156bf068d/version/v0.1/edit?utm_source=mermaid_app_widget&utm_medium=mermaid-chatgpt-app)
2. [Dependências entre módulos](https://mermaid.ai/app/projects/a43cfd20-b353-46cd-b5cc-05485310753a/diagrams/1ab0cb1c-1bb2-4f2e-ba27-f017a377d653/version/v0.1/edit?utm_source=mermaid_app_widget&utm_medium=mermaid-chatgpt-app)
3. [ER conceitual](https://mermaid.ai/app/projects/a43cfd20-b353-46cd-b5cc-05485310753a/diagrams/7a7c4d32-a306-4693-8884-2bcc72e30f89/version/v0.1/edit?utm_source=mermaid_app_widget&utm_medium=mermaid-chatgpt-app)

## Drive

Os artefatos foram reunidos em [Fase 7 - Diagramas Mermaid - Arquitetura DDD Hexagonal](https://drive.google.com/drive/folders/146BhAdKCJGWKLUsGxeJx9cedp6u-f5jH), dentro de `03 - Figuras e Tabelas` da pasta do TCC. A pasta contém fontes `.mmd`, documentação e um PNG por diagrama.

## Fontes e limites

- Código: `src/pages`, `src/modules`, `src/shared`, `scripts` e `db/migrations`.
- Testes: `tests/auth*`, `tests/formularios*`, `tests/avaliacoes.test.ts`, `tests/scoring.test.ts`, `tests/instrumentos.definition.test.ts`, caracterização de projeção e compatibilidade do pool.
- Decisões: ADRs `0001` a `0008` em `docs/arquitetura/adr`.
- O ER conceitual não é o schema físico atual.
- O ER físico é um recorte das migrations locais e do ledger criado por `scripts/db-migrate.ts`; mantém JSONB em `app_private.admin_forms`.
- Não existem diagramas ou tabelas para pacientes, respostas ou resultados individuais.
- O vínculo Preview/Production da Vercel e a execução do CI no GitHub continuam pendentes de verificação externa; o schema configurado localmente foi consultado somente leitura e contém as migrations `001`–`007`.
- PENRISK e QUALIPEN não são validados clinicamente por estes diagramas.
