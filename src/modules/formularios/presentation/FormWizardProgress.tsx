import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { Box, Typography } from "@mui/material";

const TEAL = "#015D67";
const ACCENT = "#47878E";
const BACKGROUND = "#FAFCFC";

const STEP_LABELS = ["Dados", "Domínios", "Perguntas", "Resultados"];

export type FormWizardProgressProps = {
  step: number;
  completed: readonly boolean[];
};

export default function FormWizardProgress({ step, completed }: FormWizardProgressProps) {
  return (
    <Box
      aria-label="Progresso das etapas do formulário"
      data-testid="stepper"
      sx={{
        alignItems: "flex-start",
        bgcolor: BACKGROUND,
        display: "flex",
        justifyContent: "center",
        mx: "auto",
        maxWidth: 760,
        px: { xs: 1, sm: 2 },
        py: { xs: 1.5, sm: 2 },
        width: "100%",
      }}
    >
      {STEP_LABELS.map((label, index) => {
        const stepNumber = index + 1;
        const isCurrent = index === step;
        const isComplete = completed[index] ?? false;

        return (
          <Box
            key={label}
            sx={{
              alignItems: "center",
              display: "flex",
              flex: index === STEP_LABELS.length - 1 ? "0 1 auto" : "1 1 0",
              minWidth: 0,
            }}
          >
            <Box
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`Etapa ${stepNumber}, ${label}${isComplete ? ", concluída" : ""}`}
              sx={{ alignItems: "center", display: "flex", flexDirection: "column", minWidth: { xs: 54, sm: 92 } }}
            >
              <Box
                sx={{
                  alignItems: "center",
                  bgcolor: isCurrent || isComplete ? TEAL : BACKGROUND,
                  border: `2px solid ${isCurrent || isComplete ? TEAL : ACCENT}`,
                  borderRadius: "50%",
                  color: isCurrent || isComplete ? "#fff" : TEAL,
                  display: "flex",
                  fontSize: { xs: 14, sm: 18 },
                  fontWeight: 700,
                  height: { xs: 36, sm: 52 },
                  justifyContent: "center",
                  width: { xs: 36, sm: 52 },
                }}
              >
                {isComplete && !isCurrent ? <CheckRoundedIcon fontSize="small" /> : String(stepNumber).padStart(2, "0")}
              </Box>
              <Typography
                sx={{
                  color: TEAL,
                  fontSize: { xs: 10, sm: 12 },
                  fontWeight: isCurrent || isComplete ? 700 : 500,
                  mt: 0.75,
                  textAlign: "center",
                  whiteSpace: { xs: "normal", sm: "nowrap" },
                }}
              >
                {label}
              </Typography>
            </Box>
            {index < STEP_LABELS.length - 1 && (
              <Box
                aria-hidden="true"
                sx={{ bgcolor: isComplete ? TEAL : ACCENT, height: 2, mb: { xs: 2.5, sm: 2.75 }, mx: { xs: 0.5, sm: 1 }, width: "100%" }}
              />
            )}
          </Box>
        );
      })}
    </Box>
  );
}
