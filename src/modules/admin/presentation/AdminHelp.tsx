import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Link,
  Stack,
  Typography,
} from "@mui/material";
import Head from "next/head";
import NextLink from "next/link";
import { useState } from "react";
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
  { href: "#publicar", label: "Publicar e despublicar" },
  { href: "#gerenciar", label: "Gerenciar formulários" },
  { href: "#faq", label: "Perguntas frequentes" },
];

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
        <meta name="description" content="Guia de uso da área administrativa." />
      </Head>
      <AdminHeader activePage="help" loggingOut={loggingOut} onLogout={signOut} />
      <Box component="main" sx={{ flex: 1, mx: "auto", maxWidth: 1280, px: { xs: 2, sm: 3, md: 5 }, py: { xs: 4, md: 7 }, width: "100%" }}>
        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        <Box sx={{ mb: { xs: 4, md: 6 }, maxWidth: 820 }}>
          <Typography component="h1" sx={{ color: GREEN, fontSize: { xs: 32, sm: 46 }, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.1 }}>
            Ajuda
          </Typography>
          <Typography sx={{ color: TEXT, fontSize: { xs: 16, sm: 19 }, lineHeight: 1.65, mt: 2 }}>
            Aprenda a preparar questionários e disponibilizar as versões revisadas no site.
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
            <Box component="section" id="visao-geral" sx={{ scrollMarginTop: 92 }}>
              <Typography component="h2" sx={{ color: GREEN, fontSize: { xs: 23, sm: 28 }, fontWeight: 700, mb: 1.5 }}>Visão geral</Typography>
              <Typography sx={{ color: TEXT, lineHeight: 1.75 }}>
                A página <strong>Meus Formulários</strong> concentra as ferramentas que você administra. Use a busca para localizar um formulário e observe o estado “Publicado” ou “Não publicado” antes de escolher uma ação.
              </Typography>
            </Box>

            <Box component="section" id="criar-editar" sx={{ scrollMarginTop: 92 }}>
              <Typography component="h2" sx={{ color: GREEN, fontSize: { xs: 23, sm: 28 }, fontWeight: 700, mb: 1.5 }}>Criar e editar formulários</Typography>
              <Typography sx={{ color: TEXT, lineHeight: 1.75, mb: 2 }}>Abra <Link component={NextLink} href="/admin/formularios/novo" sx={{ color: GREEN, fontWeight: 700 }}>Novo Formulário</Link> para começar. O editor tem três blocos.</Typography>
              <Stack component="ol" spacing={1.25} sx={{ color: TEXT, lineHeight: 1.7, pl: 3 }}>
                <li>Em <strong>Dados do Formulário</strong>, informe o nome e acrescente a descrição, os autores e a imagem quando necessário.</li>
                <li>Em <strong>Perguntas do Questionário</strong>, cadastre as perguntas, defina os tipos, as alternativas e os pesos e organize a ordem de apresentação.</li>
                <li>Em <strong>Faixa de Resultados</strong>, configure os intervalos de 0 a 100%, com um resultado para cada faixa e descrição opcional.</li>
              </Stack>
              <Typography sx={{ color: TEXT, lineHeight: 1.75, mt: 2 }}>Clique em <strong>Salvar alterações</strong> para guardar o trabalho. Para retomar, encontre o formulário em <strong>Meus Formulários</strong> e clique no ícone de lápis.</Typography>
            </Box>

            <Box component="section" id="publicar" sx={{ scrollMarginTop: 92 }}>
              <Typography component="h2" sx={{ color: GREEN, fontSize: { xs: 23, sm: 28 }, fontWeight: 700, mb: 1.5 }}>Publicar e despublicar</Typography>
              <Typography sx={{ color: TEXT, lineHeight: 1.75 }}>A publicação só fica disponível quando o nome, as perguntas e as faixas de resultados estão completos. As faixas precisam cobrir corretamente a escala de 0 a 100%, sem lacunas nem sobreposição.</Typography>
              <Typography sx={{ color: TEXT, lineHeight: 1.75, mt: 2 }}>Depois de publicado, o formulário fica somente para leitura. Para reabrir a edição, use <strong>Retirar formulário da publicação</strong> na lista. Isso suspende o acesso público até que você publique novamente.</Typography>
            </Box>

            <Box component="section" id="gerenciar" sx={{ scrollMarginTop: 92 }}>
              <Typography component="h2" sx={{ color: GREEN, fontSize: { xs: 23, sm: 28 }, fontWeight: 700, mb: 1.5 }}>Gerenciar formulários</Typography>
              <Typography sx={{ color: TEXT, lineHeight: 1.75, mb: 2 }}>Use as ações na linha de cada formulário para gerenciar o conteúdo.</Typography>
              <Stack component="ul" spacing={1.25} sx={{ color: TEXT, lineHeight: 1.7, pl: 3 }}>
                <li>Use <strong>Duplicar</strong> para criar uma cópia editável.</li>
                <li>Use <strong>Visualizar</strong> para abrir a página pública de um formulário publicado.</li>
                <li>Use <strong>Excluir</strong> para remover um formulário que está como “Não publicado”.</li>
              </Stack>
              <Button component={NextLink} href="/admin/formularios" sx={{ color: GREEN, fontWeight: 700, mt: 2, px: 0, textTransform: "none" }}>Ir para Meus Formulários</Button>
            </Box>

            <Box component="section" id="faq" sx={{ scrollMarginTop: 92 }}>
              <Typography component="h2" sx={{ color: GREEN, fontSize: { xs: 23, sm: 28 }, fontWeight: 700, mb: 2 }}>Perguntas frequentes</Typography>
              {[{
                id: "faq-endereco",
                question: "O endereço público muda depois de republicar?",
                answer: "O formulário mantém o endereço definido na primeira publicação, mesmo que você altere seu nome.",
              }, {
                id: "faq-duplicar",
                question: "Como preparar uma cópia sem tirar o original do ar?",
                answer: "Use Duplicar na linha do formulário publicado. O original continua disponível, e você pode trabalhar na cópia antes de publicá-la separadamente.",
              }].map((item) => (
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
