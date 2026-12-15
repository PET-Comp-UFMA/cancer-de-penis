import type { ReactNode } from "react";

export const helpSections: {
  id: string;
  label: string;
  title: string;
  content: ReactNode;
}[] = [
  {
    id: "visao-geral",
    label: "Visão geral",
    title: "Visão geral",
    content: (
      <p id="gerenciar">
        Em <strong>Meus Formulários</strong>, use a busca para encontrar um formulário
        e veja se ele está publicado. Na coluna <strong>Ações</strong>, escolha o que
        deseja fazer.
      </p>
    ),
  },
  {
    id: "criar-editar",
    label: "Criar e editar",
    title: "Criar e editar formulários",
    content: (
      <>
        <p id="dados">
          Crie um novo formulário para começar. Clique em <strong>Novo formulário</strong>,
          preencha o nome e use <strong>Próxima Etapa</strong>.
        </p>
        <p>
          Para revisar um formulário, use <strong>Editar formulário</strong>. Se estiver
          publicado, use antes <strong>Retirar formulário da publicação</strong> para
          suspender o acesso público e liberar a edição.
        </p>
      </>
    ),
  },
  {
    id: "dominios",
    label: "Domínios e perguntas",
    title: "Domínios e perguntas",
    content: (
      <>
        <p>
          Cada domínio reúne perguntas sobre um tema e tem seu próprio resultado.
          Dê um nome ao primeiro e use <strong>Adicionar domínio</strong> se precisar de outros.
        </p>
        <p id="perguntas">
          Na etapa seguinte, preencha a primeira pergunta de cada domínio, as alternativas
          e os pontos de cada resposta. Para incluir outras perguntas, use <strong>Adicionar pergunta</strong>.
        </p>
      </>
    ),
  },
  {
    id: "resultados",
    label: "Resultados",
    title: "Resultados",
    content: (
      <>
        <p>Em <strong>Exibição do resultado</strong>, escolha uma das duas opções.</p>
        <ul>
          <li>
            <strong>Mostrar faixa e intervalo de valores</strong> apresenta o percentual
            e a faixa em que ele se encaixa.
          </li>
          <li>
            <strong>Mostrar Pontuação</strong> apresenta os pontos obtidos e o máximo
            possível por domínio.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "publicar",
    label: "Salvar e publicar",
    title: "Salvar e publicar",
    content: (
      <p>
        Use <strong>Salvar alterações</strong> para guardar o rascunho. Quando o
        formulário estiver completo, use <strong>Publicar formulário</strong> para
        disponibilizá-lo no site.
      </p>
    ),
  },
  {
    id: "faq",
    label: "Perguntas frequentes",
    title: "Perguntas frequentes",
    content: null,
  },
];

export const frequentlyAskedQuestions = [
  {
    id: "faq-salvar",
    question: "As alterações são salvas automaticamente?",
    answer: "Não. Antes de sair, clique em “Salvar alterações” na última etapa e aguarde a confirmação.",
  },
  {
    id: "faq-avancar",
    question: "Por que não consigo avançar?",
    answer: "Confira os campos em vermelho e os avisos da etapa atual.",
  },
  {
    id: "faq-duplicar",
    question: "Como criar uma cópia editável?",
    answer: "Use “Duplicar formulário” na lista. A cópia começa como “Não publicado” e o original fica como está.",
  },
];
