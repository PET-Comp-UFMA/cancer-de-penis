# Auditoria da arquitetura e da worktree

Revisão de dezembro de 2026 na branch `feat/ajuste-resultados-calculos`, a partir de `176bfb0` e das alterações locais. O inventário começou com 303 arquivos versionados. A revisão combinou inventário, rastreamento de dependências, leitura de fluxos e testes. Ela descreve a cópia de trabalho. Não houve auditoria da instalação em produção, dos dados de pacientes ou da validade clínica dos instrumentos.

## Parecer

O projeto é um **monólito modular**. Um aplicativo Next.js atende o site, o painel e a API. A arquitetura hexagonal está demonstrada principalmente em formulários e avaliações. Os casos de uso recebem contratos de leitura e escrita, e a escolha de PostgreSQL acontece fora deles. Em autenticação, a separação de dependências existe, mas parte importante da política ainda é decidida dentro do adaptador de banco.

O DDD aparece na linguagem dos casos de uso e no limite de consistência do formulário. A definição, as perguntas, as alternativas e as faixas são editadas em conjunto. Uma publicação fixa uma versão para avaliação. “Domínio de avaliação”, como *Sintomas*, designa um grupo de perguntas dentro desse modelo. Um **contexto delimitado** em DDD designa o limite dentro do qual um modelo e seus termos têm um significado consistente. Contar pastas ou domínios do questionário não mede a adoção de DDD.

Na prática, o mesmo formulário mantém seu identificador ao ser editado. A revisão muda e permite recusar a gravação de uma cópia antiga. Esse conjunto funciona como um **agregado**. As regras estão distribuídas entre tipos e funções como `definitionState` e `canEditForm`, com transações no repositório. Não há uma única classe que concentre todas as invariantes.

## Três percursos no código

| Operação | Por onde passa | O que a separação permite verificar |
| --- | --- | --- |
| Publicar um formulário | A rota em `src/pages/api/formularios/[id].ts` valida o acesso. A composição em `formularios/server/service.ts` conecta o caso de uso à porta `FormRepository`. `changeFormStatus` verifica revisão e completude. O adaptador `formularios/infrastructure/repository.ts` verifica novamente a revisão sob bloqueio e grava o snapshot na transação. | Um administrador com uma cópia antiga recebe conflito. O teste de aplicação substitui o repositório por uma implementação em memória. |
| Responder a uma avaliação | A rota em `src/pages/api/avaliacoes/[catalogKey].ts` recebe respostas e revisão. `createEvaluatePublishedForm` pede a definição publicada à porta `PublishedEvaluationSnapshotReader`. O adaptador em `avaliacoes/server` traduz a definição para o modelo da avaliação. `avaliacoes/domain/scoring.ts` calcula o resultado. | O teste fornece uma versão conhecida do questionário. A aplicação confere a revisão e calcula o resultado sem gravar respostas individuais. |
| Entrar como administrador | A rota de login adapta HTTP ao caso de uso. `auth/server/service.ts` injeta o adaptador na porta `LoginPort`. `auth/infrastructure/repository.ts` verifica as credenciais e cria a sessão. | A validação do comando pode ser testada sem banco. Expiração de credenciais temporárias, limites de tentativas e operações de sessão exigem hoje testes mais próximos do adaptador. |

**Fluxo de execução e dependências são coisas diferentes.** Em execução, a aplicação chama o repositório. No código, tanto o caso de uso quanto o adaptador conhecem a porta definida pelo núcleo. O caso de uso não importa o driver de PostgreSQL. No grafo estático da revisão, os 44 arquivos de `domain` e `application` alcançaram 48 arquivos locais contando auxiliares. Nenhum caminho levou a Pages, apresentação, servidor, infraestrutura, Next, React, MUI ou `pg`. A aplicação de formulários usa `node:crypto` para gerar identificadores. Essa contagem cobre importações resolvíveis estaticamente.

## Onde fazer cada mudança

| Local | Responsabilidade |
| --- | --- |
| `src/pages/` | Rotas, renderização no servidor, entradas HTTP e ligação entre as páginas e os módulos. |
| `src/modules/` | Capacidades do produto. `formularios` edita e publica, `avaliacoes` calcula, `instrumentos` apresenta o questionário público, `auth` trata acesso e sessão. `admin`, `autores`, `inicio` e `centros-atendimento` concentram telas e conteúdo. |
| `domain/` e `application/` dentro dos módulos | Regras e vocabulário do negócio no domínio. A aplicação coordena os casos de uso, define portas e organiza entradas e saídas. Uma tela institucional simples pode existir sem essas duas pastas. |
| `presentation/`, `server/` e `infrastructure/` | Componentes e interação com o usuário, composição no servidor e implementação de serviços externos, respectivamente. |
| `src/shared/` e `src/config/` | Cabeçalho e rodapé, utilitários reutilizados, regras comuns de escala, pool PostgreSQL e configuração do tema. A regra específica de um módulo permanece no módulo que responde por ela. |
| `public/` | Imagens e demais arquivos servidos por endereço público. Remover um arquivo também retira o endereço correspondente. |
| `db/` e `scripts/` | Histórico de migrações e operações explícitas de instalação, cadastro de instrumentos, diagnóstico e manutenção. |
| `tests/`, `.github/` e `docs/` | Testes, verificações automatizadas, decisões de arquitetura, requisitos e diagramas. Os registros de fases anteriores descrevem as respectivas revisões. |
| Raiz e ambiente local | Os manifestos npm, lockfile e configurações sustentam a reprodução do projeto. `.git` preserva histórico, `.env.local` guarda configuração privada, `node_modules` contém dependências e `.next` contém saídas geradas. `.auth-test` também guarda backups e evidências, além de diretórios de teste descartáveis. |

## Achados e ações

| Prioridade | Evidência e consequência | Encaminhamento |
| --- | --- | --- |
| Alta · corrigida | O cadastro oficial considerava só as perguntas da raiz. Uma nova execução podia sobrescrever um QUALIPEN editado cujas perguntas estavam agrupadas por domínio. | A rotina reconhece a definição inicial vazia da migração. Um teste de reexecução com PostgreSQL confirmou a preservação das perguntas por domínio, da revisão, da versão publicada e da despublicação. |
| Média · corrigida | O cadastro sintético usava limites incompatíveis com o validador. Uma falha nessa etapa deixava parte da instalação gravada. | O cadastro passou a usar faixas contíguas e uma única transação para os instrumentos oficiais e o sintético. Um teste provocou falha na última inclusão, verificou a reversão das anteriores e confirmou o sucesso da tentativa seguinte. |
| Média | `FormEditor.tsx` reúne navegação, edição de domínios, imagens, cores e persistência. `FormsHome.tsx` em `formularios` concentra a lista e suas ações. | Na próxima alteração funcional, extrair uma responsabilidade por vez, começando pelo salvamento e controle de revisão do editor. Preservar a confirmação de saída e os testes de navegação. |
| Média | `auth/infrastructure/repository.ts` mistura SQL, transações e decisões de expiração, tentativas e senha. | Extrair políticas puras quando essas regras mudarem. Manter as operações que precisam ser atômicas na transação. Não há motivo identificado para introduzir ORM ou microsserviços. |
| A medir | A leitura PostgreSQL usada na avaliação carrega a definição publicada inteira, inclusive imagens e autores. O adaptador descarta esses campos antes do cálculo. | Medir tempo e volume de leitura em formulários com imagens grandes. Se o custo for relevante, a porta de avaliação já permite trocar apenas a leitura por uma projeção menor. Esta auditoria não mediu latência em produção. |
| Média | A CI executava uma lista fixa que deixava de fora testes puros recentes. O lint local também varria builds antigos de testes. | O comando `npm run test:unit` passou a descobrir os testes unitários e a CI passou a usá-lo. O lint ignora `.auth-test`. Integração e navegador continuam verificações separadas. |
| Baixa | A tradução de formulários publicados ficava na aplicação de avaliações. A seleção de pesos se repetia nos dois modos de resultado. | Tradução movida para a borda do servidor, seleção de alternativas compartilhada e importações diretas das camadas externas restringidas no lint do núcleo. |

## Limpeza realizada

- Uma tela antiga de formulários dentro de `auth` não tinha rota nem consumidor. A página utilizada continua em `formularios/presentation/FormsHome.tsx`.
- Foram removidos um reexport intermediário de cálculo, um auxiliar sem uso e as dez imagens antigas cuja retirada foi autorizada. As imagens atuais, a marca e os diagramas do projeto foram mantidos.
- A limpeza encontrou 98 pastas antigas de testes, com 4.308.334.659 bytes de conteúdo lógico. A operação verificou os caminhos e os processos, separou junções e preservou os backups antes da exclusão. A origem de novos resíduos também foi tratada nos testes.
- Permanecem deliberadamente as migrações históricas, o arquivo de dependências travadas, ferramentas de operação, testes, evidências de revisão e configurações locais necessárias. Nenhuma resposta individual foi consultada.

## Verificação final em 10 de dezembro de 2026

| Verificação | Resultado |
| --- | --- |
| TypeScript, ESLint e compilação de produção do Next.js | Aprovados. |
| Testes unitários | 125 aprovados. |
| Integração com PostgreSQL temporário | 29 aprovados, sendo 11 de autenticação, 15 de formulários e 3 de instalação e reexecução do cadastro inicial. |
| Suítes de navegador no Edge | 5 testes aprovados, incluindo o fluxo administrativo de quatro etapas, a ordem dos domínios, a apresentação dos resultados e a animação com preferência por movimento reduzido. |
| Menu público na versão compilada, com 390 px de largura | O menu abriu, mostrou quatro destinos, fechou com Escape e levou à página Autores. |

As verificações de integração e navegador usaram uma cópia local isolada. Os testes que exigem dados usaram PostgreSQL temporário. O tempo de leitura de formulários em produção e a validade clínica dos instrumentos ficam fora dos resultados acima.

## Referências de arquitetura

[Eric Evans, *Domain-Driven Design Reference*](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf), especialmente *Bounded Context*, *Ubiquitous Language* e *Aggregate*. Esses conceitos fundamentam a análise do vocabulário e dos limites do modelo.

[Alistair Cockburn, *Hexagonal Architecture* (2005)](https://alistair.cockburn.us/hexagonal-architecture), especialmente a separação entre interior e exterior e a substituição de adaptadores em testes. No projeto, compare com as [decisões de arquitetura](adr/) e com os [testes dos casos de uso de formulários](../../tests/formularios.application.test.ts).
