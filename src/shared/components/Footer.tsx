import Image from "next/image";
import { Box, Typography } from "@mui/material";

const partnerTileHeight = 88;
const partnerLabelHeight = 16;
const partnerLabelGap = 16;

const labelSx = {
  mb: `${partnerLabelGap}px`,
  color: "rgba(250, 252, 252, .8)",
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: "1.92px",
  lineHeight: `${partnerLabelHeight}px`,
  textTransform: "uppercase",
} as const;

const logoTileSx = {
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  height: partnerTileHeight,
  borderRadius: "12px",
  "&:focus-visible": {
    outline: "2px solid #fff",
    outlineOffset: 3,
  },
} as const;

export default function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: "#015D67", color: "#FAFCFC", borderTop: "1px solid #fff" }}>
      <Box sx={{ px: { xs: 3, sm: 4, lg: 5 }, pt: { xs: 4, lg: "57px" }, pb: { xs: 4, lg: "66px" } }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", lg: "row" },
            justifyContent: "space-between",
            alignItems: { xs: "center", lg: "flex-start" },
            gap: 4,
            maxWidth: 1212,
            mx: "auto",
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              alignItems: { xs: "center", lg: "flex-end" },
              gap: { xs: 1.5, sm: 3, lg: 4 },
              minWidth: 0,
              minHeight: { lg: partnerLabelHeight + partnerLabelGap + partnerTileHeight },
            }}
          >
            {/* Compensa a margem transparente inferior da marca no SVG. */}
            <Box sx={{ flexShrink: 0, transform: { lg: "translateY(15px)" }, lineHeight: 0 }}>
              <Image src="/logo-avaliapen.svg" alt="AvaliaPen — Câncer de Pênis" width={210} height={90} unoptimized />
            </Box>
            <Typography
              component="p"
              sx={{ maxWidth: 300, transform: { lg: "translateY(5px)" }, fontSize: 14, fontWeight: 500, lineHeight: 1.6, textAlign: { xs: "center", sm: "left" } }}
            >
              Informações sobre a prevenção do câncer de pênis, questionários de avaliação e orientações para encontrar serviços de atendimento especializado.
            </Typography>
          </Box>
          <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, alignItems: { xs: "center", sm: "flex-start" }, gap: { xs: 3, sm: 4, lg: 0 } }}>
            <Box component="section" aria-labelledby="footer-realizacao" sx={{ minWidth: { lg: 323 } }}>
              <Typography component="h2" id="footer-realizacao" sx={{ ...labelSx, textAlign: { xs: "center", sm: "left" } }}>
                Realização
              </Typography>
              <Box component="ul" sx={{ display: "flex", gap: 1.5, listStyle: "none", p: 0, m: 0 }}>
                <Box component="li">
                  <Box component="a" href="https://portalpadrao.ufma.br/site" sx={{ ...logoTileSx, width: partnerTileHeight }}>
                    <Image src="/footer-ufma.png" alt="Universidade Federal do Maranhão (UFMA)" width={partnerTileHeight} height={partnerTileHeight} unoptimized />
                  </Box>
                </Box>
                <Box component="li">
                  <Box component="a" href="https://www.instagram.com/clini.ufma/" sx={{ ...logoTileSx, bgcolor: "#fff", width: 126 }}>
                    <Image src="/footer-clini.png" alt="Laboratório de Clinimetria e Reabilitação (CLINI)" width={92} height={40} unoptimized />
                  </Box>
                </Box>
              </Box>
            </Box>
            <Box component="section" aria-labelledby="footer-patrocinio">
              <Typography component="h2" id="footer-patrocinio" sx={{ ...labelSx, textAlign: { xs: "center", sm: "left" } }}>
                Patrocínio
              </Typography>
              <Box component="a" href="https://www.fapema.br" sx={{ ...logoTileSx, bgcolor: "#fff", width: 156 }}>
                <Image
                  src="/footer-fapema.png"
                  alt="Fundação de Amparo à Pesquisa e ao Desenvolvimento Científico e Tecnológico do Maranhão (FAPEMA)"
                  width={119}
                  height={44}
                  unoptimized
                />
              </Box>
              <Typography component="p" sx={{ mt: 1.5, maxWidth: 156, color: "#fff", fontSize: 12, lineHeight: "16px", textAlign: { xs: "center", sm: "left" } }}>
                Financiamento FAPEMA: Processo APP-02679/25
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
      <Typography
        component="p"
        sx={{ borderTop: "1px solid #E5EEEF", px: 3, py: "14px", color: "rgba(250, 252, 252, .85)", fontSize: 12, lineHeight: "16px", textAlign: "center" }}
      >
        © 2026 Copyright: PETComp Câncer de Pênis
      </Typography>
    </Box>
  );
}
