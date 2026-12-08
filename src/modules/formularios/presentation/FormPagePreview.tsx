import { Box, Typography } from "@mui/material";
import { FormInstanceHero } from "@/modules/instrumentos/presentation/FormInstanceHome";

const logoSx = { display: "block", width: "13cqi" } as const;
const partnerLogoSx = { display: "block", height: "6cqi", width: "auto" } as const;
const partnerTileSx = { ...partnerLogoSx, maxWidth: "100%", objectFit: "contain", bgcolor: "#fff", borderRadius: "0.8cqi", p: "0.4cqi" } as const;

export default function FormPagePreview({ title, description, image }: {
  title: string;
  description: string;
  image: string;
}) {
  return (
    <Box component="figure" data-testid="form-page-preview" sx={{ m: 0, minWidth: 0 }}>
      <Typography component="figcaption" sx={{ color: "#425466", fontSize: 15, fontWeight: 700, mb: 1 }}>
        Prévia da página inicial
      </Typography>
      <Box aria-hidden="true" sx={{ border: "1px solid #D9D9D9", borderRadius: "6px", containerType: "inline-size", overflow: "hidden" }}>
        <Box sx={{ alignItems: "center", bgcolor: "#015D67", color: "#fff", display: "flex", justifyContent: "space-between", px: "3cqi" }}>
          <Box component="img" src="/logo-avaliapen.svg" alt="" sx={logoSx} />
          <Box sx={{ display: "flex", gap: "4cqi", fontSize: "1.25cqi", fontWeight: 600 }}>
            <Box component="span" sx={{ textDecoration: "underline" }}>Avaliação</Box>
            <span>Autores</span>
            <span>Página Inicial</span>
          </Box>
        </Box>
        <FormInstanceHero title={title.trim() || "Nome do formulário"} description={description} heroImage={image} />
        <Box sx={{ alignItems: "center", bgcolor: "#015D67", color: "#FAFCFC", display: "flex", gap: "2cqi", p: "3cqi" }}>
          <Box component="img" src="/logo-avaliapen.svg" alt="" sx={logoSx} />
          <Typography sx={{ flex: 1, fontSize: "1cqi", lineHeight: 1.5 }}>
            Informações sobre a prevenção do câncer de pênis, questionários de avaliação e orientações para encontrar serviços de atendimento especializado.
          </Typography>
          <Box sx={{ display: "flex", gap: "2cqi", fontSize: "0.9cqi", textTransform: "uppercase" }}>
            <Box>
              Realização
              <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "0.8cqi", mt: "0.6cqi", width: "26cqi" }}>
                <Box component="img" src="/footer-clini.png" alt="" sx={partnerTileSx} />
                <Box component="img" src="/footer-ppgsad.png" alt="" sx={partnerTileSx} />
                <Box component="img" src="/footer-ppgef.png" alt="" sx={partnerTileSx} />
                <Box component="img" src="/footer-ufma.png" alt="" sx={{ ...partnerLogoSx, maxWidth: "100%", objectFit: "contain" }} />
              </Box>
            </Box>
            <Box>
              Patrocínio
              <Box component="img" src="/footer-fapema.png" alt="" sx={{ ...partnerTileSx, mt: "0.6cqi" }} />
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
