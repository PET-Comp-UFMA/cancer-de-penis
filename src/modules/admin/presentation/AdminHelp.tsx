import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Card,
  GlobalStyles,
  Link,
  Stack,
  Typography,
} from "@mui/material";
import Head from "next/head";
import { useRouter } from "next/router";
import { useState } from "react";
import { getSession, logout } from "@/modules/auth/presentation/api";
import { AdminHeader } from "./AdminChrome";
import { frequentlyAskedQuestions, helpSections } from "./adminHelpContent";

const GREEN = "#015D67";
const BACKGROUND = "#FAFCFC";
const TEXT = "#425466";
const BORDER = "#D9D9D9";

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
    <Box id="admin-help" sx={{ bgcolor: BACKGROUND, display: "flex", flex: 1, flexDirection: "column" }}>
      {/* Keep the viewport as the scroll container for the sticky header and index. */}
      <GlobalStyles styles={{ "html:has(#admin-help), body:has(#admin-help)": { overflowX: "clip" } }} />
      <Head>
        <title>Ajuda | Administração</title>
        <meta name="description" content="Ajuda para criar formulários, organizar domínios e perguntas, configurar resultados e gerenciar publicações." />
      </Head>
      <AdminHeader activePage="help" loggingOut={loggingOut} onLogout={signOut} />

      <Box
        component="main"
        sx={{
          alignContent: "start",
          alignItems: "start",
          columnGap: { lg: 3 },
          display: "grid",
          flex: 1,
          gridTemplateAreas: { xs: '"intro" "index" "sections"', lg: '"index intro ." "index sections ."' },
          gridTemplateColumns: { xs: "minmax(0, 760px)", lg: "minmax(0, 1fr) 760px minmax(0, 1fr)" },
          justifyContent: "center",
          px: { xs: 2, sm: 3 },
          py: { xs: 4, md: 7 },
          rowGap: { xs: 3, sm: 4, lg: 6 },
          textAlign: "left",
          width: "100%",
        }}
      >
        <Box sx={{ gridArea: "intro" }}>
          {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
          <Typography component="h1" sx={{ color: GREEN, fontSize: { xs: 32, sm: 46 }, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.1 }}>
            Ajuda
          </Typography>
          <Typography sx={{ color: TEXT, fontSize: { xs: 16, sm: 19 }, lineHeight: 1.65, mt: 2 }}>
            Aprenda a criar e gerenciar formulários.
          </Typography>
        </Box>

        <Card
          component="nav"
          aria-label="Seções da ajuda"
          sx={{
            border: `1px solid ${BORDER}`,
            borderRadius: 2,
            boxShadow: "none",
            gridArea: "index",
            justifySelf: { lg: "center" },
            maxWidth: { lg: 220 },
            p: 1,
            width: "100%",
            "@media (min-height: 480px)": {
              position: { lg: "sticky" },
              top: { lg: 88 },
            },
          }}
        >
          <Box
            component="ul"
            sx={{ display: "flex", flexDirection: { lg: "column" }, flexWrap: "wrap", gap: 0.5, listStyle: "none", m: 0, p: 0 }}
          >
            {helpSections.map(({ id, label }) => (
              <Box component="li" key={id} sx={{ minWidth: 0, maxWidth: "100%" }}>
                <Link
                  href={`#${id}`}
                  underline="none"
                  sx={{
                    borderRadius: 1,
                    color: TEXT,
                    display: "block",
                    fontSize: 14,
                    overflowWrap: "anywhere",
                    px: 1,
                    py: { xs: 0.5, lg: 1 },
                    "&:hover": { bgcolor: "#E7F3F3", color: GREEN },
                    "&:focus-visible": { outline: `2px solid ${GREEN}` },
                  }}
                >
                  {label}
                </Link>
              </Box>
            ))}
          </Box>
        </Card>

        <Stack spacing={{ xs: 5, md: 7 }} sx={{ gridArea: "sections", minWidth: 0, overflowWrap: "anywhere" }}>
          {helpSections.map(({ id, title, content }) => (
            <Box
              aria-labelledby={`${id}-title`}
              component="section"
              id={id}
              key={id}
              tabIndex={-1}
              sx={{ scrollMarginTop: 92 }}
            >
              <Typography component="h2" id={`${id}-title`} sx={{ color: GREEN, fontSize: { xs: 23, sm: 28 }, fontWeight: 700, mb: 2 }}>
                {title}
              </Typography>
              {id === "faq" ? (
                frequentlyAskedQuestions.map((item) => (
                  <Accordion
                    disableGutters
                    key={item.id}
                    sx={{ border: `1px solid ${BORDER}`, boxShadow: "none", "&:before": { display: "none" }, "&:not(:last-child)": { borderBottom: 0 } }}
                  >
                    <AccordionSummary
                      aria-controls={`${item.id}-content`}
                      expandIcon={<ExpandMoreRoundedIcon sx={{ color: GREEN }} />}
                      id={`${item.id}-header`}
                      sx={{ minHeight: 58, px: { xs: 2, sm: 2.5 }, "& .MuiAccordionSummary-content": { my: 1.5, minWidth: 0 } }}
                    >
                      <Typography component="span" sx={{ color: GREEN, fontSize: 15, fontWeight: 700 }}>
                        {item.question}
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={{ borderTop: `1px solid ${BORDER}`, px: { xs: 2, sm: 2.5 }, py: 2 }}>
                      <Typography sx={{ color: TEXT, lineHeight: 1.7 }}>{item.answer}</Typography>
                    </AccordionDetails>
                  </Accordion>
                ))
              ) : (
                <Stack
                  spacing={2}
                  sx={{
                    typography: "body1",
                    color: TEXT,
                    lineHeight: 1.75,
                    "& p[id]": { scrollMarginTop: "92px" },
                    "& ul, & ol": { paddingInlineStart: "1.5em" },
                    "& li + li": { mt: 0.5 },
                  }}
                >
                  {content}
                </Stack>
              )}
            </Box>
          ))}
        </Stack>
      </Box>
    </Box>
  );
}
