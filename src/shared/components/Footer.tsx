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

const realizationLogoSx = {
  width: "calc(100% - 16px)",
  height: "72px",
  objectFit: "contain",
} as const;

export default function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: "#015D67", color: "#FAFCFC", borderTop: "1px solid #fff" }}>
      <Box sx={{ px: { xs: 3, sm: 4, lg: 5 }, pt: { xs: 4, lg: "57px" }, pb: { xs: 4, lg: "66px" } }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              md: "minmax(0, 1fr) 156px",
              lg: "minmax(0, 1.15fr) minmax(0, 1fr) 156px",
            },
            alignItems: "start",
            columnGap: { xs: 0, md: 6, lg: 7, xl: 10 },
            rowGap: { xs: 5, md: 6, lg: 0 },
            maxWidth: 1440,
            mx: "auto",
          }}
        >
          <Box
            sx={{
              gridColumn: { xs: "auto", md: "1 / -1", lg: "auto" },
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              alignItems: { xs: "center", lg: "flex-start" },
              justifyContent: { xs: "center", lg: "flex-start" },
              gap: { xs: 1.5, sm: 3, lg: 3, xl: 4 },
              minWidth: 0,
              pt: { lg: `${partnerLabelHeight + partnerLabelGap}px` },
            }}
          >
            <Box sx={{ flexShrink: 0, width: { xs: 210, lg: 180, xl: 210 }, lineHeight: 0 }}>
              <Image
                src="/logo-avaliapen.svg"
                alt="AvaliaPen — Câncer de Pênis"
                width={210}
                height={90}
                unoptimized
                style={{ width: "100%", height: "auto", maxWidth: "210px" }}
              />
            </Box>
            <Typography
              component="p"
              sx={{ maxWidth: { xs: 300, lg: "none" }, flex: { lg: 1 }, fontSize: 14, fontWeight: 500, lineHeight: 1.6, textAlign: { xs: "center", sm: "left" } }}
            >
              Informações sobre a prevenção do câncer de pênis, questionários de avaliação e orientações para encontrar serviços de atendimento especializado.
            </Typography>
          </Box>
          <Box component="section" aria-labelledby="footer-realizacao" sx={{ minWidth: 0 }}>
              <Typography component="h2" id="footer-realizacao" sx={{ ...labelSx, textAlign: "left" }}>
                Realização
              </Typography>
              <Box component="ul" sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" }, gap: 1.5, listStyle: "none", p: 0, m: 0 }}>
                <Box component="li" sx={{ minWidth: 0 }}>
                  <Box component="a" href="https://www.instagram.com/clini.ufma/" title="Laboratório de Clinimetria e Reabilitação (CLINI)" sx={{ ...logoTileSx, bgcolor: "#fff", width: "100%" }}>
                    <Image src="/footer-clini.png" alt="Laboratório de Clinimetria e Reabilitação (CLINI)" width={92} height={40} unoptimized style={realizationLogoSx} />
                  </Box>
                </Box>
                <Box component="li" sx={{ minWidth: 0 }}>
                  <Box component="a" href="https://www.instagram.com/ufma.ppgsad" title="Programa de Pós-graduação em Saúde do Adulto (PPGSAD)" sx={{ ...logoTileSx, bgcolor: "#fff", width: "100%" }}>
                    <Image src="/footer-ppgsad.png" alt="Programa de Pós-graduação em Saúde do Adulto (PPGSAD)" width={504} height={326} unoptimized style={realizationLogoSx} />
                  </Box>
                </Box>
                <Box component="li" sx={{ minWidth: 0 }}>
                  <Box component="a" href="https://www.instagram.com/ppgef_ufma/" title="Programa de Pós-graduação em Educação Física (PPGEF)" sx={{ ...logoTileSx, bgcolor: "#fff", width: "100%" }}>
                    <Image src="/footer-ppgef.png" alt="Programa de Pós-graduação em Educação Física (PPGEF)" width={590} height={275} unoptimized style={realizationLogoSx} />
                  </Box>
                </Box>
                <Box component="li" sx={{ minWidth: 0 }}>
                  <Box component="a" href="https://portalpadrao.ufma.br/site" title="Universidade Federal do Maranhão (UFMA)" sx={{ ...logoTileSx, width: "100%" }}>
                    <Image src="/footer-ufma.png" alt="Universidade Federal do Maranhão (UFMA)" width={partnerTileHeight} height={partnerTileHeight} unoptimized style={realizationLogoSx} />
                  </Box>
                </Box>
              </Box>
          </Box>
          <Box component="section" aria-labelledby="footer-patrocinio" sx={{ width: { xs: 156, md: "auto" }, justifySelf: { xs: "center", md: "stretch" } }}>
              <Typography component="h2" id="footer-patrocinio" sx={{ ...labelSx, textAlign: "left" }}>
                Patrocínio
              </Typography>
              <Box component="a" href="https://www.fapema.br" sx={{ ...logoTileSx, bgcolor: "#fff", width: "100%" }}>
                <Image
                  src="/footer-fapema.png"
                  alt="Fundação de Amparo à Pesquisa e ao Desenvolvimento Científico e Tecnológico do Maranhão (FAPEMA)"
                  width={119}
                  height={44}
                  unoptimized
                />
              </Box>
              <Typography component="p" sx={{ mt: 1.5, maxWidth: 156, color: "#fff", fontSize: 12, lineHeight: "16px", textAlign: "center" }}>
                Financiamento FAPEMA: Processo APP-02679/25
              </Typography>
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
