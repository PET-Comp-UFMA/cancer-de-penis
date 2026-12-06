# Revisão de notação dos diagramas — Fase 7

## Decisão

Os diagramas não serão forçados a uma única linguagem. O conjunto usa a notação adequada ao propósito:

| Finalidade | Notação adotada | Motivo |
|---|---|---|
| contexto e containers | C4 | distingue pessoas, sistema, containers e suas relações sem misturar detalhes de código |
| dependências internas | visão de componentes/dependências | mostra o monólito modular, ports, adapters e composition root |
| domínio | UML Class Diagram | evidencia agregados, entidades, value objects e operação transitória |
| estados | UML State Machine | separa estados, eventos, guardas e ações |
| cenários | UML Sequence Diagram | mostra participantes, chamadas e caminhos alternativos |
| implantação | UML Deployment View representada em Mermaid | separa nodes, artifacts e comunicações de runtime |
| banco físico | ER | representa tabelas, PK, FK, UK, JSONB e constraints PostgreSQL |
| CI/operação | visão de pipeline/atividade | separa entrega e rotinas controladas da topologia de runtime |

Mermaid é a ferramenta de desenho e exportação, não uma norma de arquitetura. Em particular, `flowchart` não adquire semântica UML formal automaticamente; por isso os diagramas declaram tipo, estado, escopo e legenda.

## Conformidade aplicada

- A UML formal de referência é a especificação UML 2.5.1 do OMG: <https://www.omg.org/spec/UML/2.5.1/PDF>.
- O C4 é usado como modelo complementar de visualização arquitetural: <https://c4model.com/diagrams>.
- A notação C4 exige níveis de abstração e relações rotuladas; módulos dentro do mesmo processo não são containers independentes nem microsserviços: <https://c4model.com/diagrams/notation>.
- A sequência usa `alt` para erros de CSRF, credencial, concorrência, versão e validação; a sintaxe correspondente é suportada pelo Mermaid: <https://mermaid.js.org/syntax/sequenceDiagram.html>.
- O ER físico preserva apenas relações e atributos presentes nas migrations locais; JSONB continua sendo a forma de persistência do agregado.

## Classificação dos desenhos

- `AS-IS`: observável no código, migrations, configuração ou testes locais.
- `TO-BE/conceitual`: modelo de domínio desejado; não afirma tabelas nem comportamento publicado.
- `PENDENTE`: depende de execução externa, banco remoto, Preview/Production ou confirmação no GitHub.

## Critérios de aceite

1. Cada diagrama tem um único propósito e público-alvo.
2. O tipo, estado e escopo estão declarados nos comentários e no catálogo.
3. Contexto não contém pastas, endpoints ou classes.
4. Containers representam unidades de execução; `auth`, `formularios`, `instrumentos` e `avaliacoes` continuam componentes do mesmo monólito.
5. O domínio não afirma que o JSONB foi normalizado em `questions`, `alternatives`, `result_bands` ou `form_versions`.
6. Sequências mostram caminhos de erro relevantes e não registram respostas, score ou resultado individual.
7. O deployment não confunde pipeline GitHub/Vercel com topologia de runtime.
8. Cores não são o único significado: há legenda ou estereótipos textuais.
9. PENRISK e QUALIPEN aparecem apenas como capacidades existentes; nenhuma regra clínica é criada ou alterada.

## Limites de evidência

- A execução local do workflow não comprova sua execução no GitHub.
- A configuração local da Vercel não comprova Preview/Production.
- Migrations locais não comprovam que o banco remoto conectado pelo pgAdmin esteja atualizado.
- O diagrama conceitual é deliberadamente mais rico que o schema físico atual; essa diferença é uma decisão documentada, não uma migration implícita.
