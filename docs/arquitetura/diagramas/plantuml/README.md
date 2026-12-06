# Diagramas físicos do banco — PlantUML

Fontes PlantUML do schema local observado em `app_private`. Os arquivos foram
abertos e renderizados pelo PlantUML4Idea no IntelliJ IDEA 2026.2.3.

## Catálogo

| Arquivo | Conteúdo |
|---|---|
| [`00-banco-completo.puml`](./00-banco-completo.puml) | ER físico completo: cinco tabelas, PK/FK/UK e índices principais |
| [`01-auth-sessoes-rate-limit.puml`](./01-auth-sessoes-rate-limit.puml) | Contas administrativas, sessões e limites de autenticação |
| [`02-formularios-jsonb-publicacao.puml`](./02-formularios-jsonb-publicacao.puml) | `admin_forms`, proprietário, JSONB editável e snapshot publicado |
| [`03-seguranca-acesso-rls.puml`](./03-seguranca-acesso-rls.puml) | Roles, grants/revokes e policies RLS comprovadas |
| [`04-evolucao-migrations.puml`](./04-evolucao-migrations.puml) | Evolução física das migrations `001`–`007` e do ledger |

As imagens PNG correspondentes ficam em [`./png/`](./png/) e foram enviadas
para a pasta do Google Drive indicada na solicitação.

## Como visualizar no IntelliJ

1. Abra qualquer arquivo `.puml` neste diretório.
2. Coloque o cursor dentro do código PlantUML.
3. O painel **PlantUML** do PlantUML4Idea mostra o preview renderizado.

Os diagramas são `AS-IS local`: derivam das migrations e scripts versionados.
O banco remoto não é afirmado como atualizado quando a consulta de diagnóstico
não consegue ser executada. Os itens `authors`, `questions` e `resultBands`
mostrados no diagrama de formulários são conteúdo JSONB, não tabelas físicas.
Não há tabelas de pacientes, respostas ou resultados individuais.
