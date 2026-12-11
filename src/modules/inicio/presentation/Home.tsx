import Head from "next/head";
import { Box, Container, Typography, Button } from "@mui/material";
import Header from "@/shared/components/Header";

export function HomeContent() {
  return (
    <>
      {/* Hero Section */}
      <Box
        component="section"
        aria-label="Instrumentos de avaliação"
        sx={{
          minHeight: "85vh",
          display: "flex",
          alignItems: "center",
          backgroundImage: {
            xs: 'linear-gradient(rgba(0, 32, 38, .64), rgba(0, 32, 38, .64)), url("/inicio-cirurgia.png")',
            md: 'url("/inicio-cirurgia.png")',
          },
          backgroundSize: "cover",
          backgroundPosition: { xs: "38% center", md: "right center" },
          backgroundRepeat: "no-repeat",
          position: "relative",
          pt: { xs: 12, md: 10 },
          pb: { xs: 6, md: 8 },
        }}
      >
        <Container maxWidth={false} sx={{ position: "relative", zIndex: 2, px: { xs: 3, md: 4, lg: "6vw" } }}>
          <Box
            sx={{
              maxWidth: "650px",
              width: { xs: "100%", md: "48%", lg: "45%" },
              ml: { xs: 0, md: "auto" },
            }}
          >
            <Typography
              variant="overline"
              sx={{
                fontWeight: 600,
                mb: 2,
                color: { xs: "#FAFCFC", md: "#00343B" },
                letterSpacing: 2,
                fontSize: "0.85rem",
                display: "block",
              }}
            >
              AVALIAÇÃO E SAÚDE
            </Typography>
            <Typography
              variant="h2"
              component="h1"
              sx={{
                fontWeight: 700,
                mb: 3,
                color: { xs: "#FAFCFC", md: "#00343B" },
                lineHeight: 1.2,
                textShadow: "0 2px 4px rgba(0, 32, 38, .18)",
                fontSize: { xs: "2.5rem", md: "3rem", lg: "3.5rem" },
              }}
            >
              Instrumentos de Avaliação de Câncer de Pênis
            </Typography>
            <Typography
              sx={{
                mb: 5,
                color: { xs: "#FAFCFC", md: "#001E24" },
                fontSize: { xs: "1rem", md: "1.15rem" },
                lineHeight: 1.6,
              }}
            >
              Ferramentas de avaliação para o rastreio do risco de desenvolver câncer de pênis e para avaliar a qualidade de vida em pacientes com câncer de pênis.
            </Typography>
            <Button
              variant="contained"
              href="/tela-avaliacao"
              sx={{
                bgcolor: "#00ACB1",
                color: "#FFFFFF",
                border: "1px solid",
                borderColor: { xs: "#FAFCFC", md: "transparent" },
                borderRadius: 1.5,
                px: 5,
                py: 1.8,
                textTransform: "none",
                fontWeight: 600,
                fontSize: "1rem",
                boxShadow: "0 4px 12px rgba(1, 93, 103, 0.2)",
                "&:hover": {
                  bgcolor: "#00999E",
                  boxShadow: "0 6px 16px rgba(1, 93, 103, 0.3)",
                  transform: "translateY(-2px)",
                  transition: "all 0.3s ease",
                },
              }}
            >
              Saiba mais
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Seção Informativa */}
      <Box
        component="section"
        sx={{
          py: { xs: 6, md: 10 },
          bgcolor: "#FFFFFF",
        }}
      >
        <Container maxWidth="lg">
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              mb: 4,
              color: "#1E6B73",
              lineHeight: 1.4,
            }}
          >
            O que é câncer de Pênis? Entenda a doença, seus sinais e a
            importância do diagnóstico precoce
          </Typography>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              mb: 3,
              color: "#2C3E50",
              fontSize: "1.25rem",
            }}
          >
            Entenda o câncer de pênis
          </Typography>
          <Typography
            sx={{
              color: "#5A6C7D",
              lineHeight: 1.9,
              fontSize: "1.05rem",
              textAlign: "justify",
              pr: 2,
            }}
          >
            O câncer de pênis é uma doença rara que ocorre quando células
            malignas crescem na pele e nos tecidos do pênis. Ele inicia-se com
            células anormais que se multiplicam de forma descontrolada, podendo
            se espalhar para outras partes do corpo. O câncer mais comum do
            órgão é o carcinoma de células escamosas, que afeta mais de 95% dos
            casos. Entre as causas, estão fatores como falta de higiene,
            infecções por HPV (papilomavírus humano) e o hábito de fumar. A
            cirurgia de fimose e a realização da circuncisão diminuem o risco de
            desenvolver essa doença.
          </Typography>
        </Container>
      </Box>

    </>
  );
}

export default function Home() {
  return (
    <>
      <Head>
        <title>Prevenção Câncer de Pênis</title>
        <meta name="description" content="Ferramentas de avaliação de risco e de qualidade de vida, informações sobre câncer de pênis e centros de atendimento." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <Header />
      <HomeContent />
    </>
  );
}
