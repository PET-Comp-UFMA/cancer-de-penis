"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Typography } from "@mui/material";
import type { EvaluatePublishedFormResult } from "@/modules/avaliacoes/application/dto/evaluate-published-form";
import type { FormDefinition } from "../domain/form-definitions";
import { getFormBasePath } from "../domain/form-definitions";
import { isScorable } from "../domain/scoring";
import { useScoringSession } from "./ScoringSessionContext";
import FormInstanceLayout from "./FormInstanceLayout";
import ResultDashboard, { type ResultDomain } from "./ResultDashboard";
import { useAdminPreview } from "@/shared/components/AdminPreviewContext";

type FormResultProps = {
  form: FormDefinition;
  publishedRevision: number;
};

type ResultView =
  | { kind: "not-scorable" }
  | { kind: "no-session" }
  | { kind: "error" }
  | { kind: "revision-conflict" }
  | { kind: "result"; result: EvaluatePublishedFormResult };

export default function FormResult({ form, publishedRevision }: FormResultProps) {
  const isAdmin = useAdminPreview();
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
    } else if (session.result.publishedRevision !== publishedRevision) {
      setView({ kind: "revision-conflict" });
    } else {
      setView({ kind: "result", result: session.result });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.catalogKey, publishedRevision]);

  const result = view?.kind === "result" ? view.result : null;
  const scopedResult = result && "dimensions" in result ? result : null;
  const general = result && "dimensions" in result ? result.general : result;
  const domains: ResultDomain[] = [
    ...(general ? [{ id: "general", name: scopedResult ? "Resultado geral" : form.title, percentage: general.percentage, band: general.band, resultBands: form.resultBands }] : []),
    ...(scopedResult?.dimensions.map((domain) => ({
      ...domain,
      id: `dimension:${domain.id}`,
      resultBands: form.dimensions?.find(({ id }) => id === domain.id)?.resultBands ?? [domain.band],
    })) ?? []),
  ];

  return (
    <FormInstanceLayout form={form} pageTitle={`Resultado - ${form.title}`}>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6,
          px: 2,
          pt: { xs: 5, md: 9 },
          pb: { xs: 6, md: 12 },
          minHeight: 700,
        }}
      >
        <Typography
          component="h1"
          sx={{ color: "#015D67", fontSize: { xs: 34, md: 46 }, fontWeight: 700, textAlign: "center" }}
        >
          Resultado
        </Typography>

        <Box sx={{ width: "100%", maxWidth: 880 }}>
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
          {view?.kind === "revision-conflict" && (
            <Alert severity="warning">
              Este formulário foi atualizado após o cálculo. Responda a avaliação novamente para ver o resultado com as faixas atuais.
            </Alert>
          )}
          {result && (
            <ResultDashboard domains={domains} completionPath={isAdmin ? "/admin/formularios" : "/tela-avaliacao"} />
          )}
          {!result && <Button
            href={getFormBasePath(form)}
            variant="contained"
            sx={{ mt: 3, bgcolor: "#015D67", textTransform: "none", borderRadius: 2 }}
          >
            Voltar à avaliação
          </Button>}
        </Box>
      </Box>
    </FormInstanceLayout>
  );
}
