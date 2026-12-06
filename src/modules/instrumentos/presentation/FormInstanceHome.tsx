import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { Box, Button, Typography } from "@mui/material";
import type { FormDefinition } from "../domain/form-definitions";
import { getFormQuestionnairePath } from "../domain/form-definitions";
import FormInstanceLayout from "./FormInstanceLayout";

type FormInstanceHomeProps = {
  form: FormDefinition;
};

type FormInstanceHeroProps = Pick<FormDefinition, "title" | "description" | "heroImage"> & {
  questionnaireHref?: string;
};

const desktopImageClip = "ellipse(94% 92% at 3% 50%)";
const startButtonSx = {
  bgcolor: "#00ACB1",
  color: "#FAFCFC",
  borderRadius: 2,
  px: 2.5,
  py: 1.1,
  textTransform: "none",
  fontSize: 16,
  fontWeight: 600,
  "&:hover": { bgcolor: "#008E93" },
} as const;

export default function FormInstanceHome({ form }: FormInstanceHomeProps) {
  return (
    <FormInstanceLayout form={form} pageTitle={`${form.title} - Câncer de Pênis`}>
      <FormInstanceHero
        title={form.title}
        description={form.description}
        heroImage={form.heroImage}
        questionnaireHref={getFormQuestionnairePath(form)}
      />
    </FormInstanceLayout>
  );
}

export function FormInstanceHero({ title, description, heroImage, questionnaireHref }: FormInstanceHeroProps) {
  const preview = questionnaireHref === undefined;

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: preview ? "56% 44%" : { xs: "1fr", md: "56% 44%" },
        minHeight: preview ? "46cqi" : { xs: 600, md: 662 },
        width: "100%",
        overflow: "hidden",
        bgcolor: "#FFFFFF",
        boxShadow: "0 1px 9px rgba(0,0,0,0.16)",
      }}
    >
      <Box
        sx={{
          width: "100%",
          minHeight: preview ? 0 : { xs: 300, md: 662 },
          overflow: "hidden",
          position: preview ? "relative" : undefined,
          clipPath: preview ? desktopImageClip : { xs: "none", md: desktopImageClip },
        }}
      >
        <Box
          component="img"
          src={heroImage}
          alt={preview ? "" : `Imagem de apresentação do ${title}`}
          sx={{
            display: "block",
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center",
            ...(preview ? { position: "absolute", inset: 0 } : {}),
          }}
        />
      </Box>

      <Box
        sx={{
          minWidth: 0,
          px: preview ? "2.8cqi" : { xs: 3, md: 5 },
          py: preview ? "2cqi" : { xs: 5, md: 0 },
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          textAlign: "left",
          overflowWrap: preview ? "anywhere" : undefined,
        }}
      >
        <Typography
          sx={{
            color: "#00ACB1",
            fontSize: preview ? "1.53cqi" : { xs: 18, md: 22 },
            lineHeight: 1.25,
            fontWeight: 700,
            mb: preview ? "0.55cqi" : 1,
            whiteSpace: "nowrap",
          }}
        >
          Avaliação e Saúde
        </Typography>
        <Typography
          component={preview ? "p" : "h1"}
          sx={{
            color: "#015D67",
            fontSize: preview ? "4.86cqi" : { xs: 52, sm: 62, md: 70 },
            lineHeight: 1.05,
            fontWeight: 700,
            mb: preview ? "0.55cqi" : 1,
          }}
        >
          {title}
        </Typography>
        <Typography
          sx={{
            color: "#454D5D",
            fontSize: preview ? "1.18cqi" : { xs: 15, md: 17 },
            lineHeight: 1.65,
            maxWidth: 610,
            mb: preview ? "1.11cqi" : 2,
          }}
        >
          {description}
        </Typography>
        {preview ? (
          <Box component="span" sx={{ ...startButtonSx, display: "inline-flex", alignItems: "center", gap: "0.55cqi", px: "1.4cqi", py: "0.6cqi", borderRadius: "1.1cqi", fontSize: "1.11cqi", lineHeight: 1.75 }}>
            <ArrowForwardRoundedIcon sx={{ fontSize: "1.4cqi" }} />
            Iniciar
          </Box>
        ) : (
          <Button
            variant="contained"
            href={questionnaireHref}
            startIcon={<ArrowForwardRoundedIcon />}
            sx={startButtonSx}
          >
            Iniciar
          </Button>
        )}
      </Box>
    </Box>
  );
}
