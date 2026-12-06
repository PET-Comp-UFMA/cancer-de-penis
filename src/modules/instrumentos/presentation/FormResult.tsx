"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Link, Typography } from "@mui/material";
import type { EvaluatePublishedFormResult } from "@/modules/avaliacoes/application/dto/evaluate-published-form";
import type { FormDefinition } from "../domain/form-definitions";
import { getFormBasePath } from "../domain/form-definitions";
import { isScorable, type ScoreResult } from "../domain/scoring";
import { useScoringSession } from "./ScoringSessionContext";
import FormInstanceLayout from "./FormInstanceLayout";
import RiskGauge from "./RiskGauge";

type FormResultProps = {
  form: FormDefinition;
};

type ResultView =
  | { kind: "not-scorable" }
  | { kind: "no-session" }
  | { kind: "error" }
  | { kind: "result"; result: EvaluatePublishedFormResult };

function ResultPanel({ band, percentage, title, caption }: Pick<ScoreResult, "band" | "percentage"> & { title?: string; caption?: string }) {
  return (
    <Box component="section" sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
      {title && <Typography component="h2" sx={{ color: "#015D67", fontSize: 22, fontWeight: 700 }}>{title}</Typography>}
      <Box sx={{ bgcolor: "#E1F5E4", border: "1.5px solid #8BC48B", borderRadius: 2, px: 2.5, py: 1.5, width: "100%", textAlign: "center" }}>
        <Typography component="p" sx={{ color: "#0F3C3E", fontSize: 15 }}>
          <Box component="span" sx={{ fontWeight: 700 }}>{band.risk}.</Box>{" "}{band.description}
        </Typography>
      </Box>
      <Box sx={{ border: "1.5px solid #015D67", borderRadius: 3, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, px: 3, py: 4 }}>
        <Typography component="p" sx={{ color: "#0F3C3E", fontSize: 20, fontWeight: 700 }}>{band.risk}</Typography>
        <RiskGauge percentage={percentage} caption={caption} />
      </Box>
    </Box>
  );
}

export default function FormResult({ form }: FormResultProps) {
  const { takeResult } = useScoringSession();
  const [view, setView] = useState<ResultView | null>(null);
  // takeResult is a one-time, destructive read (see ScoringSessionContext).
  // Guard against React StrictMode's dev-only double-invoke of effects,
  // which would otherwise consume the session on the first pass and find it
  // already gone on the second — this ref persists across that double
  // invoke (the component instance itself isn't remounted), but starts
  // fresh on any genuine later remount, so real read-once semantics hold.
  const consumedRef = useRef(false);

  useEffect(() => {
    if (!isScorable(form) && !form.dimensions?.some(isScorable)) {
      setView({ kind: "not-scorable" });
      return;
    }
    if (consumedRef.current) return;
    consumedRef.current = true;
    const session = takeResult(form.catalogKey);
    if (!session) {
      setView({ kind: "no-session" });
    } else if (session.status === "error") {
      setView({ kind: "error" });
    } else {
      setView({ kind: "result", result: session.result });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.catalogKey]);

  const result = view?.kind === "result" ? view.result : null;
  const scopedResult = result && "dimensions" in result ? result : null;
  const general = result && "dimensions" in result ? result.general : result;

  return (
    <FormInstanceLayout form={form} pageTitle={`Resultado - ${form.title}`}>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 5,
          px: 2,
          py: { xs: 6, md: 9 },
          minHeight: 520,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.75,
            color: "#015D67",
            fontSize: 16,
            fontWeight: 700,
          }}
        >
          <Link href={getFormBasePath(form)} underline="none" sx={{ color: "inherit" }}>
            Avaliação
          </Link>
          <Typography component="span">→</Typography>
          <Typography component="span" sx={{ textDecoration: "underline" }}>
            Resultado
          </Typography>
        </Box>

        <Typography
          component="h1"
          sx={{ color: "#015D67", fontSize: { xs: 34, md: 46 }, fontWeight: 700, textAlign: "center" }}
        >
          Resultado {form.title.toUpperCase()}
        </Typography>

        <Box sx={{ width: "100%", maxWidth: 640 }}>
          {(view === null || view.kind === "not-scorable") && (
            <Alert severity="info">
              A tela está vinculada à instância correta do formulário. O cálculo e a interpretação clínica deste instrumento ainda não estão disponíveis nesta base.
            </Alert>
          )}
          {view?.kind === "no-session" && (
            <Alert severity="warning">
              Não encontramos respostas para exibir um resultado. Responda o questionário para ver seu resultado.
            </Alert>
          )}
          {view?.kind === "error" && (
            <Alert severity="error">
              Não foi possível calcular seu resultado. Responda o questionário novamente.
            </Alert>
          )}
          {result && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {general && <ResultPanel band={general.band} percentage={general.percentage} title={scopedResult ? "Resultado geral" : undefined} />}
              {scopedResult?.dimensions.map(({ id, name, band, percentage }) => (
                <ResultPanel key={id} title={name} band={band} percentage={percentage} caption="Porcentagem da pontuação" />
              ))}
            </Box>
          )}
          <Button
            href={getFormBasePath(form)}
            variant="contained"
            sx={{ mt: 3, bgcolor: "#015D67", textTransform: "none", borderRadius: 2 }}
          >
            Voltar à avaliação
          </Button>
        </Box>
      </Box>
    </FormInstanceLayout>
  );
}
