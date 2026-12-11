import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Card,
  CardContent,
  Link,
  Stack,
  Typography,
} from "@mui/material";
import Head from "next/head";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/router";
import { AdminHeader } from "./AdminChrome";
import { getSession, logout } from "@/modules/auth/presentation/api";

const GREEN = "#015D67";
const BACKGROUND = "#FAFCFC";
const TEXT = "#425466";
const BORDER = "#D9D9D9";

const sections = [
  { href: "#visao-geral", label: "Visão geral" },
  { href: "#criar-editar", label: "Criar e editar" },
  { href: "#dados", label: "Dados do formulário" },
  { href: "#dominios", label: "Domínios de avaliação" },
  { href: "#perguntas", label: "Perguntas por domínio" },
  { href: "#resultados", label: "Resultados" },
  { href: "#publicar", label: "Salvar e publicar" },
  { href: "#gerenciar", label: "Ações dos formulários" },
  { href: "#faq", label: "Perguntas frequentes" },
];

const frequentlyAskedQuestions = [
  {
    id: "faq-gerais",
    question: "Onde cadastro perguntas gerais?",
    answer: "Crie um domínio chamado Gerais ou Perguntas Gerais. O editor não adiciona uma seção de perguntas gerais automaticamente. Ao editar um formulário antigo com perguntas fora dos domínios, dê um nome ao grupo existente na etapa 02 antes de continuar.",
  }, {
    id: "faq-avancar",
    question: "Por que Próxima Etapa está desabilitado?",
    answer: "Há alguma informação obrigatória pendente na etapa atual. Confira os campos em vermelho e as mensagens de orientação. Na etapa de perguntas, use o seletor de domínio para revisar também os outros grupos indicados como pendentes.",
  }, {
    id: "faq-salvar",
    question: "As alterações são salvas automaticamente?",
    answer: "Não. Avançar ou voltar entre etapas mantém o preenchimento enquanto você edita, mas não grava as alterações. Use Salvar alterações na etapa 04 e aguarde a mensagem Alterações salvas. O salvamento depende de o preenchimento ser válido.",
  }, {
    id: "faq-sair",
    question: "O que acontece se eu sair com alterações não salvas?",
    answer: "Ao sair pelos links ou botões do painel, o aviso oferece Continuar editando, Sair sem salvar ou Salvar e sair. Se o salvamento falhar, você permanece no editor para corrigir as pendências. Antes de fechar ou recarregar a página, ou usar Voltar do navegador, salve no editor: nesses casos, a confirmação do navegador não oferece a opção Salvar e sair.",
  }, {
    id: "faq-alternar-resultado",
    question: "Perco as faixas ao selecionar Mostrar Pontuação?",
    answer: "Não. Os campos e botões das faixas ficam ocultos, mas as configurações existentes são preservadas. Ao voltar a Mostrar faixa e intervalo de valores, elas reaparecem para edição. Antes de publicar nesse modo, revise se as faixas estão completas e válidas.",
  }, {
    id: "faq-pontuacao",
    question: "O número antes da barra é a quantidade de respostas?",
    answer: "Não. Em Mostrar Pontuação, esse número é a soma dos pesos das alternativas escolhidas no domínio. Por exemplo, 3/10 significa 3 pontos obtidos de um máximo possível de 10 pontos. A quantidade de perguntas aparece separadamente. Pesos negativos e resultados iguais a zero são mantidos na pontuação.",
  }, {
    id: "faq-publicar",
    question: "Por que não consigo publicar?",
    answer: "Verifique o nome do formulário, os nomes dos domínios, os enunciados, os textos das alternativas e todas as pontuações. No modo de faixas, cada domínio também precisa de uma escala percentual calculável e de faixas completas de 0 a 100%, com os resultados preenchidos.",
  }, {
    id: "faq-visualizar",
    question: "Por que o ícone de visualizar está desabilitado?",
    answer: "A página pública só pode ser visualizada depois da publicação. Antes disso, ao anexar uma imagem na etapa 01, você pode conferir a prévia da página inicial no próprio editor.",
  }, {
    id: "faq-editar",
    question: "Por que não consigo editar um formulário publicado?",
    answer: "Formulários publicados ficam somente para leitura. Em Meus Formulários, use Retirar formulário da publicação e depois Editar formulário. Publique novamente quando a revisão terminar. Para preparar uma versão separada mantendo o original no ar, use Duplicar.",
  }, {
    id: "faq-endereco",
    question: "O endereço público muda depois de republicar?",
    answer: "O formulário mantém o endereço definido na primeira publicação, mesmo que você altere seu nome. Uma cópia é um formulário separado e recebe seu próprio endereço ao ser publicada.",
  }, {
    id: "faq-duplicar",
    question: "Como preparar uma cópia sem tirar o original do ar?",
    answer: "Use Duplicar na linha do formulário publicado. O original continua disponível, e a cópia começa como Não publicado. Revise os dados, domínios, perguntas e resultados da cópia antes de publicá-la separadamente.",
  }, {
    id: "faq-autores",
    question: "Cadastrar um autor dá acesso ao painel?",
    answer: "Não. Os autores são os créditos exibidos na página do formulário. Informar nome, instituição ou foto de alguém não cria uma conta e não concede permissão de edição.",
  }, {
    id: "faq-localizar",
    question: "Não encontrei meu formulário. O que devo conferir?",
    answer: "Apague o texto da busca para voltar à listagem completa, confira as outras páginas e verifique se entrou na conta que administra o formulário. Publicados e não publicados aparecem na mesma lista. Um formulário excluído não pode ser recuperado pelo painel.",
  }, {
    id: "faq-revisao",
    question: "O que fazer se aparecer uma mensagem de formulário atualizado?",
    answer: "Outra edição pode ter sido salva enquanto você estava com o formulário aberto. Confira o que ainda precisa guardar antes de recarregar a página; depois abra a versão mais recente e refaça os ajustes necessários. Recarregar descarta alterações que ainda não foram salvas.",
  },
];

function HelpSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <Box component="section" id={id} aria-labelledby={`${id}-title`} sx={{ scrollMarginTop: 92 }}>
    <Typography component="h2" id={`${id}-title`} sx={{ color: GREEN, fontSize: { xs: 23, sm: 28 }, fontWeight: 700, mb: 2 }}>{title}</Typography>
    <Stack spacing={2} sx={{ color: TEXT, lineHeight: 1.75 }}>{children}</Stack>
  </Box>;
}

function HelpText({ children }: { children: ReactNode }) {
  return <Typography sx={{ lineHeight: 1.75 }}>{children}</Typography>;
}

function HelpList({ children, ordered = false }: { children: ReactNode; ordered?: boolean }) {
  return <Stack component={ordered ? "ol" : "ul"} spacing={1.25} sx={{ pl: 3, m: 0 }}>{children}</Stack>;
}

export default function AdminHelp() {
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function signOut() {
    setLoggingOut(true);
    setError("");
    try {
      let token = (await getSession()).csrfToken;
      try {
        await logout(token);
      } catch (caught) {
        if ((caught as Error & { status?: number }).status !== 403) throw caught;
        token = (await getSession()).csrfToken;
        await logout(token);
      }
      await router.replace("/admin/login");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível sair.");
      setLoggingOut(false);
    }
  }

  return (
    <Box sx={{ bgcolor: BACKGROUND, display: "flex", flex: 1, flexDirection: "column" }}>
      <Head>
        <title>Ajuda | Administração</title>
        <meta name="description" content="Ajuda para criar formulários, organizar domínios e perguntas, configurar resultados e gerenciar publicações." />
      </Head>
      <AdminHeader activePage="help" loggingOut={loggingOut} onLogout={signOut} />
      <Box component="main" sx={{ flex: 1, mx: "auto", maxWidth: 1280, px: { xs: 2, sm: 3, md: 5 }, py: { xs: 4, md: 7 }, width: "100%" }}>
        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        <Box sx={{ mb: { xs: 4, md: 6 }, maxWidth: 820 }}>
          <Typography component="h1" sx={{ color: GREEN, fontSize: { xs: 32, sm: 46 }, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.1 }}>
            Ajuda
          </Typography>
          <Typography sx={{ color: TEXT, fontSize: { xs: 16, sm: 19 }, lineHeight: 1.65, mt: 2 }}>
            Consulte o passo a passo para criar formulários, organizar domínios, configurar resultados e gerenciar suas publicações.
          </Typography>
        </Box>

        <Box sx={{ alignItems: "start", display: "grid", gap: { xs: 3, md: 7 }, gridTemplateColumns: { xs: "1fr", md: "220px minmax(0, 1fr)" } }}>
          <Card component="nav" aria-label="Seções da ajuda" sx={{ border: `1px solid ${BORDER}`, borderRadius: 2, boxShadow: "none", position: { md: "sticky" }, top: { md: 88 } }}>
            <CardContent sx={{ p: { xs: 2, md: 2.5 }, "&:last-child": { pb: { xs: 2, md: 2.5 } } }}>
              <Typography sx={{ color: GREEN, fontSize: 13, fontWeight: 700, mb: 1.5 }}>Neste guia</Typography>
              <Stack component="ul" spacing={0.5} sx={{ listStyle: "none", m: 0, p: 0 }}>
                {sections.map((section) => (
                  <Box component="li" key={section.href}>
                    <Link href={section.href} underline="none" sx={{ borderRadius: 1, color: TEXT, display: "block", fontSize: 14, p: 1, "&:hover": { bgcolor: "#E7F3F3", color: GREEN } }}>
                      {section.label}
                    </Link>
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>

          <Stack spacing={{ xs: 5, md: 7 }} sx={{ minWidth: 0 }}>
            <HelpSection id="visao-geral" title="Visão geral">
              <HelpText><strong>Meus Formulários</strong> reúne os formulários da sua conta. A listagem mostra nome, descrição, situação, última atualização e ações. Use a busca e a paginação para localizar o que precisa.</HelpText>
              <HelpList>
                <li><strong>Não publicado:</strong> permite preparar ou revisar o conteúdo; a página pública fica indisponível.</li>
                <li><strong>Publicado:</strong> está disponível para os usuários do site e fica somente para leitura no editor.</li>
                <li>Clique no <strong>nome do formulário</strong> para abri-lo ou use os ícones de <strong>Ações</strong>. Passe o mouse sobre cada ícone para consultar sua função.</li>
              </HelpList>
            </HelpSection>

            <HelpSection id="criar-editar" title="Criar e editar formulários">
              <HelpText>Crie um novo formulário para começar. Em <strong>Meus Formulários</strong>, o botão <strong>Novo formulário</strong> abre o editor com quatro etapas:</HelpText>
              <HelpList ordered>
                <li><Link href="#dados" sx={{ color: GREEN }}>Dados do formulário</Link>: nome, descrição, imagem e autores.</li>
                <li><Link href="#dominios" sx={{ color: GREEN }}>Domínios de avaliação</Link>: grupos que organizam as perguntas.</li>
                <li><Link href="#perguntas" sx={{ color: GREEN }}>Perguntas por domínio</Link>: enunciados, alternativas e pontuações.</li>
                <li><Link href="#resultados" sx={{ color: GREEN }}>Resultados</Link>: apresentação por faixas ou somente por pontuação.</li>
              </HelpList>
              <HelpText>Use <strong>Próxima Etapa</strong> e <strong>Etapa Anterior</strong> para navegar. O avanço é liberado quando os campos exigidos na etapa estão preenchidos. Corrija os campos em vermelho e confira as mensagens de pendência.</HelpText>
            </HelpSection>

            <HelpSection id="dados" title="01 — Dados do formulário">
              <HelpList>
                <li><strong>Nome do Formulário:</strong> preencha o título que será apresentado aos usuários.</li>
                <li><strong>Descrição:</strong> apresente o objetivo do questionário e as orientações iniciais.</li>
                <li><strong>Adicionar imagem:</strong> escolha uma imagem PNG, JPEG, WebP ou GIF de até 2 MB. A recomendação é 1200 × 1000 px, com o assunto centralizado.</li>
                <li><strong>Prévia da página inicial:</strong> aparece após anexar a imagem e acompanha as alterações do nome e da descrição. Use-a para conferir o enquadramento.</li>
                <li><strong>Autores do Formulário:</strong> informe nomes e instituições quando necessário. Use Adicionar autor para incluir outras pessoas e o ícone de câmera para anexar ou trocar uma foto.</li>
              </HelpList>
              <HelpText>Descrição, imagem e créditos dos autores são opcionais. Os campos de texto exibem contadores para indicar o limite de caracteres.</HelpText>
            </HelpSection>

            <HelpSection id="dominios" title="02 — Domínios de avaliação">
              <HelpText>Domínios são grupos de perguntas com resultado próprio. Crie pelo menos um e defina os nomes nesta etapa; as perguntas serão preenchidas na próxima.</HelpText>
              <HelpList>
                <li><strong>Adicionar:</strong> nomeie o primeiro domínio e use Adicionar domínio para incluir outros.</li>
                <li><strong>Renomear:</strong> clique na caneta ou dê dois cliques no nome. Enter confirma; Escape cancela.</li>
                <li><strong>Ordenar:</strong> as setas definem a sequência dos domínios no questionário.</li>
                <li><strong>Excluir:</strong> a lixeira remove o domínio e seu conteúdo. O primeiro item não pode ser excluído.</li>
              </HelpList>
              <HelpText>Para perguntas gerais, crie um domínio chamado <strong>Gerais</strong> ou <strong>Perguntas Gerais</strong>.</HelpText>
            </HelpSection>

            <HelpSection id="perguntas" title="03 — Perguntas por domínio">
              <HelpText>Selecione o <strong>Domínio de avaliação</strong> que deseja preencher. Ao entrar nesta etapa, cada domínio sem perguntas recebe uma pergunta inicial de duas opções. Preencha o enunciado, o texto de cada alternativa e sua pontuação.</HelpText>
              <HelpList>
                <li><strong>Duas Opções:</strong> começa com duas alternativas editáveis. É possível adicionar outras, mantendo pelo menos duas.</li>
                <li><strong>Escala Likert:</strong> começa com cinco alternativas de concordância e pesos de −2 a 2. Os textos e pesos podem ser editados; mantenha pelo menos três alternativas.</li>
                <li><strong>Adicionar pergunta:</strong> escolha o tipo para incluir outro item no domínio selecionado.</li>
                <li><strong>Adicionar alternativa:</strong> inclua mais opções e informe o texto e o peso de cada uma. Zero é uma pontuação válida; um campo vazio é uma pendência.</li>
                <li><strong>Ordenar perguntas:</strong> use as setas ou arraste pelo marcador da pergunta. A ordem será refletida no questionário.</li>
                <li><strong>Excluir:</strong> use a lixeira correspondente para remover uma pergunta ou uma alternativa, respeitando o mínimo de opções do tipo escolhido.</li>
              </HelpList>
              <HelpText>Os pesos seguem a regra do questionário que você está cadastrando. Confira todos os domínios antes de avançar: um enunciado, uma alternativa ou uma pontuação pendente em outro grupo também impede a próxima etapa.</HelpText>
            </HelpSection>

            <HelpSection id="resultados" title="04 — Resultados">
              <HelpText>O seletor <strong>Exibição do resultado</strong> define como os resultados de todos os domínios serão apresentados. Cada domínio é calculado a partir das respostas às suas próprias perguntas.</HelpText>
              <Box sx={{ bgcolor: "#fff", border: `1px solid ${BORDER}`, borderRadius: 2, p: { xs: 2, sm: 2.5 } }}>
                <Typography component="h3" sx={{ color: GREEN, fontSize: 18, fontWeight: 700, mb: 1.5 }}>Mostrar faixa e intervalo de valores</Typography>
                <HelpList>
                  <li>É o modo padrão. O resultado mostra percentual, arco semicircular, interpretação e legenda das faixas do domínio.</li>
                  <li>Selecione um domínio e use <strong>Adicionar faixa</strong> ou <strong>Preencher faixas padrão (Baixo/Médio/Alto)</strong>. O preenchimento padrão substitui as faixas daquele domínio.</li>
                  <li>As faixas cobrem de <strong>0 a 100%</strong>. O início da primeira e o final da última ficam fixos. Edite os limites finais intermediários com números inteiros; os próximos inícios são ajustados automaticamente.</li>
                  <li>A primeira faixa inclui o limite inicial e o final. As seguintes começam <strong>acima de</strong> seu limite inicial e incluem o final. Por exemplo: de 0 até 33%, acima de 33 até 66%, e acima de 66 até 100%.</li>
                  <li>Uma única faixa vai de 0 a 100%. Quando já houver duas ou mais, os novos intervalos são inseridos antes da última faixa. Preencha os limites e os nomes dos resultados, sem lacunas ou sobreposições.</li>
                  <li>Informe o <strong>Resultado/Risco</strong> e, se desejar, uma descrição. Escolha a cor na paleta de cada faixa; o arco e a legenda usam essa mesma cor.</li>
                  <li>O padrão Baixo/Médio/Alto vem com verde, amarelo e vermelho. Revise os intervalos, nomes e cores conforme a configuração do questionário.</li>
                </HelpList>
              </Box>
              <Box sx={{ bgcolor: "#fff", border: `1px solid ${BORDER}`, borderRadius: 2, p: { xs: 2, sm: 2.5 } }}>
                <Typography component="h3" sx={{ color: GREEN, fontSize: 18, fontWeight: 700, mb: 1.5 }}>Mostrar Pontuação</Typography>
                <HelpList>
                  <li>Exibe somente a pontuação obtida e o máximo possível de cada domínio, por exemplo <strong>3/10</strong>, junto da quantidade de perguntas.</li>
                  <li>O editor apresenta um resumo do máximo de pontos e da quantidade de perguntas por domínio. Os campos e botões de faixas ficam ocultos.</li>
                  <li>Esse modo não apresenta percentual, arco ou interpretação por faixa. As faixas existentes ficam preservadas para uma futura troca de modo.</li>
                  <li>No resultado, o usuário pode alternar entre os domínios pelas setas ou pelo <strong>Sumário</strong>.</li>
                </HelpList>
              </Box>
            </HelpSection>

            <HelpSection id="publicar" title="Salvar, publicar e despublicar">
              <HelpList>
                <li><strong>Salvar alterações:</strong> guarda o preenchimento sem colocar o formulário no ar. Conclua os nomes e as perguntas dos domínios; as faixas podem ficar pendentes em um rascunho, desde que os valores já informados sejam válidos. Aguarde a mensagem de sucesso.</li>
                <li><strong>Publicar formulário:</strong> salva e disponibiliza a configuração completa. No modo de faixas, todos os domínios precisam de perguntas, pontuações e faixas válidas; em Mostrar Pontuação, as faixas não são exigidas.</li>
                <li><strong>Retirar formulário da publicação:</strong> suspende o acesso público e libera a edição. Depois de revisar, publique novamente.</li>
                <li><strong>Voltar para Meus Formulários:</strong> retorna à listagem. Se houver alterações não salvas, o editor pede que você escolha como sair.</li>
              </HelpList>
              <HelpText>Salvar não é o mesmo que publicar. Um formulário salvo como <strong>Não publicado</strong> continua indisponível para os usuários do site. A ação de publicação também pode ser usada na listagem quando a configuração salva estiver completa.</HelpText>
            </HelpSection>

            <HelpSection id="gerenciar" title="Ações dos formulários">
              <HelpText>Na coluna <strong>Ações</strong> de Meus Formulários, os ícones ficam disponíveis conforme a situação do formulário:</HelpText>
              <HelpList>
                <li><strong>Visualizar formulário (olho):</strong> abre a página pública quando o formulário está publicado.</li>
                <li><strong>Publicar formulário:</strong> disponibiliza um formulário salvo e completo.</li>
                <li><strong>Retirar formulário da publicação:</strong> interrompe o acesso público e permite revisar o conteúdo.</li>
                <li><strong>Editar formulário (caneta):</strong> abre a edição quando o formulário está como Não publicado, inclusive se ele já tiver sido publicado antes.</li>
                <li><strong>Duplicar formulário:</strong> abre uma cópia editável e não publicada. O original não é alterado.</li>
                <li><strong>Excluir formulário (lixeira):</strong> disponível apenas para Não publicado. A confirmação remove permanentemente o formulário, suas perguntas e configurações. Essa ação não pode ser desfeita.</li>
              </HelpList>
            </HelpSection>

            <Box component="section" id="faq" aria-labelledby="faq-title" sx={{ scrollMarginTop: 92 }}>
              <Typography component="h2" id="faq-title" sx={{ color: GREEN, fontSize: { xs: 23, sm: 28 }, fontWeight: 700, mb: 2 }}>Perguntas frequentes</Typography>
              {frequentlyAskedQuestions.map((item) => (
                <Accordion key={item.id} disableGutters sx={{ border: `1px solid ${BORDER}`, boxShadow: "none", "&:before": { display: "none" }, "&:not(:last-child)": { borderBottom: 0 } }}>
                  <AccordionSummary aria-controls={`${item.id}-content`} expandIcon={<ExpandMoreRoundedIcon sx={{ color: GREEN }} />} id={`${item.id}-header`} sx={{ minHeight: 58, px: { xs: 2, sm: 2.5 }, "& .MuiAccordionSummary-content": { my: 1.5 } }}>
                    <Typography sx={{ color: GREEN, fontSize: 15, fontWeight: 700 }}>{item.question}</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ borderTop: `1px solid ${BORDER}`, px: { xs: 2, sm: 2.5 }, py: 2 }}><Typography sx={{ color: TEXT, lineHeight: 1.7 }}>{item.answer}</Typography></AccordionDetails>
                </Accordion>
              ))}
            </Box>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
