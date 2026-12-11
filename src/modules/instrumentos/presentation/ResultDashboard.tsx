import { useCallback, useId, useState } from "react";
import Image from "next/image";
import { Box, Button, Divider, IconButton, Link, Stack, Typography, useMediaQuery } from "@mui/material";
import type { FormResultBand } from "../domain/form-definitions";
import { getBandAppearance, getGaugeValue } from "./result-visuals";
import RiskGauge from "./RiskGauge";
import { compareResultBandBounds, continuousResultBands } from "@/shared/lib/result-bands";

const GREEN = "#015D67";

type InterpretedResultDomain = {
  resultDisplay?: "interpretation";
  id: string;
  name: string;
  percentage: number;
  band: FormResultBand;
  resultBands: readonly FormResultBand[];
};

type ScoreResultDomain = {
  resultDisplay: "score";
  id: string;
  name: string;
  score: number;
  minScore: number;
  maxScore: number;
  questionCount: number;
  percentage?: never;
  band?: never;
  resultBands?: never;
};

export type ResultDomain = InterpretedResultDomain | ScoreResultDomain;
const scoreNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 20 });

export default function ResultDashboard({ domains, completionPath }: { domains: readonly ResultDomain[]; completionPath: string }) {
  const [selection, setSelection] = useState({ id: domains[0]?.id, revision: 0 });
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)", { noSsr: true });
  const selected = domains.find(({ id }) => id === selection.id) ?? domains[0];
  const target = getGaugeValue(selected?.percentage ?? 0).percentage;
  const animationKey = selected ? `${selected.id}:${target}:${selection.revision}` : "";
  const onGaugeComplete = useCallback((key: string) => {
    if (key !== animationKey) return;
    setCompletedKey(key);
  }, [animationKey]);
  const panelId = useId();
  const summaryId = useId();
  if (!selected) return null;

  const scoreOnly = selected.resultDisplay === "score";
  const ready = scoreOnly || reducedMotion || completedKey === animationKey;
  const selectDomain = (id: string) => {
    if (id === selected.id) return;
    setSelection((current) => ({ id, revision: current.revision + 1 }));
  };
  const index = domains.indexOf(selected);
  const appearance = scoreOnly
    ? { fill: GREEN, background: "#fff", border: "#D9D9D9" }
    : getBandAppearance(selected.band.risk, selected.band.color);
  const bands = scoreOnly ? [] : continuousResultBands(selected.resultBands).sort(compareResultBandBounds);
  const selectedBandId = scoreOnly ? undefined : selected.band.id;
  const arrow = (offset: -1 | 1) => {
    const target = domains[index + offset];
    return target ? (
      <IconButton aria-label={`Ver resultado de ${target.name}`} onClick={() => selectDomain(target.id)} sx={{ color: GREEN, width: 40, height: 40 }}>
        <Image src="/resultados/chevron-left.svg" width={20} height={20} alt="" style={{ transform: offset === 1 ? "rotate(180deg)" : undefined }} />
      </IconButton>
    ) : <Box aria-hidden="true" sx={{ width: 40 }} />;
  };

  return (
    <Box data-testid="result-dashboard" data-result-display={scoreOnly ? "score" : "interpretation"} data-animation-state={ready ? "ready" : "gauge"} sx={{ position: "relative", display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, width: "100%", maxWidth: 880, mx: "auto" }}>
      <Box role="status" aria-live="polite" aria-atomic="true" data-testid="result-announcement" sx={{ position: "absolute", width: 1, height: 1, p: 0, m: "-1px", overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap", border: 0 }}>
        {ready ? selected.resultDisplay === "score"
          ? `${selected.name}: ${scoreNumber.format(selected.score)} de ${scoreNumber.format(selected.maxScore)} pontos. ${selected.questionCount} ${selected.questionCount === 1 ? "pergunta" : "perguntas"}.`
          : `${selected.name}: ${target}%. ${selected.band.risk}.${selected.band.description ? ` ${selected.band.description}` : ""}` : ""}
      </Box>
      <Box component="section" id={panelId} aria-labelledby={`${panelId}-title`} sx={{ bgcolor: "#fff", border: "1px solid #D9D9D9", borderRadius: "11px", p: { xs: 2, sm: 2.75 }, display: "flex", flexDirection: "column", minWidth: 0, minHeight: 478, zIndex: 1 }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "40px minmax(0, 1fr) 40px", alignItems: "center", minHeight: 40 }}>
          {arrow(-1)}
          <Typography component="h2" id={`${panelId}-title`} sx={{ color: GREEN, fontSize: 19, fontWeight: 600, textAlign: "center", overflowWrap: "anywhere" }}>
            {domains.length > 1 ? `${index + 1}. ` : ""}{selected.name}
          </Typography>
          {arrow(1)}
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {selected.resultDisplay === "score" ? <>
            <Box sx={{ flex: 1, minHeight: 276, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, py: 4, minWidth: 0 }}>
              <Typography data-testid="score-value" component="p" aria-label={`${scoreNumber.format(selected.score)} de ${scoreNumber.format(selected.maxScore)} pontos`} sx={{ color: GREEN, fontSize: { xs: 56, sm: 93 }, lineHeight: 1.1, fontWeight: 700, letterSpacing: "-2px", fontVariantNumeric: "tabular-nums", textAlign: "center", overflowWrap: "anywhere", maxWidth: "100%" }}>
                {scoreNumber.format(selected.score)}/{scoreNumber.format(selected.maxScore)}
              </Typography>
              <Typography component="p" sx={{ color: "#667085", fontSize: 16, textAlign: "center" }}>Pontuação deste domínio</Typography>
            </Box>
            <Divider sx={{ borderColor: "#E4E8EA" }} />
            <Typography data-testid="score-question-count" component="p" sx={{ color: "#667085", fontSize: 13, textAlign: "center", mt: 3, mb: 1.5 }}>
              {selected.questionCount} {selected.questionCount === 1 ? "pergunta neste domínio" : "perguntas neste domínio"}
            </Typography>
          </> : <>
          <Box sx={{ px: { xs: 0, sm: 2 }, pt: 5, pb: 4, flex: 1, display: "flex", alignItems: "center" }}>
            <RiskGauge percentage={selected.percentage} color={appearance.fill} caption={domains.length > 1 ? "Porcentagem deste domínio" : "Porcentagem da pontuação"} animationKey={animationKey} duration={selection.revision > 0 ? 700 : 2200} reducedMotion={reducedMotion} onAnimationComplete={onGaugeComplete} />
          </Box>
          <Divider sx={{ borderColor: "#E4E8EA" }} />
          <Box data-testid="result-interpretation" sx={{ bgcolor: appearance.background, border: `1px solid ${appearance.border}`, borderRadius: "8px", p: 2, mt: 2.5, mx: { xs: 0, sm: 2.75 }, color: "#371E1E", fontSize: 13, lineHeight: "20px", overflowWrap: "anywhere" }}>
            <strong>{selected.band.risk}.</strong>{selected.band.description ? ` ${selected.band.description}` : ""}
          </Box>
          </>}
        </Box>
      </Box>

      <Box component="aside" data-testid="result-summary" aria-labelledby={summaryId} sx={{ bgcolor: "#fff", border: "1px solid #D9D9D9", borderRadius: { xs: "11px", md: "0 11px 11px 0" }, ml: { md: "-1px" }, mt: { xs: 2, md: 0 }, p: { xs: 2.5, sm: 3 }, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Typography component="h2" id={summaryId} sx={{ color: GREEN, fontSize: 19, fontWeight: 600, mb: 3 }}>Sumário</Typography>
        <Stack component="nav" aria-label="Resultados por domínio" spacing={1.5} sx={{ mb: 3 }}>
          {domains.map((domain, domainIndex) => (
            <Button key={domain.id} aria-current={domain.id === selected.id ? "true" : undefined} aria-controls={panelId} onClick={() => selectDomain(domain.id)} sx={{ bgcolor: domain.id === selected.id ? "#E7F0F0" : "#fff", border: `1px solid ${domain.id === selected.id ? GREEN : "#D9E1E3"}`, borderRadius: "7px", color: domain.id === selected.id ? GREEN : "#667085", fontSize: 13, fontWeight: domain.id === selected.id ? 600 : 500, textTransform: "none", minHeight: 52, px: 2, py: 1.25, overflowWrap: "anywhere", "&:hover": { bgcolor: "#EEF5F5", borderColor: GREEN } }}>
              {domains.length > 1 ? `${domainIndex + 1}. ` : ""}{domain.name}
            </Button>
          ))}
        </Stack>
        {!scoreOnly && <Box component="section" data-testid="result-bands" aria-label={`Faixas de ${selected.name}`} sx={{ mb: 3 }}>
          <Typography component="h3" sx={{ color: GREEN, fontSize: 14, fontWeight: 600, mb: 1.5 }}>Faixas de resultado (%)</Typography>
          <Stack component="ul" spacing={1.25} sx={{ m: 0, p: 0, listStyle: "none" }}>
            {bands.map((band, bandIndex) => (
              <Box component="li" key={band.id} sx={{ display: "grid", gridTemplateColumns: "14px minmax(0, 1fr) auto", gap: 1, alignItems: "center", color: "#475763", fontSize: 13, fontWeight: band.id === selectedBandId ? 700 : 400 }}>
                <Box aria-hidden="true" data-testid="band-color-swatch" sx={{ width: 14, height: 14, borderRadius: "3px", bgcolor: getBandAppearance(band.risk, band.color).fill, border: "1px solid #667085" }} />
                <span>{band.risk}</span>
                <span aria-label={`${bandIndex === 0 ? 'De' : 'Acima de'} ${band.minScore}% até ${band.maxScore}%`}>{bandIndex === 0 ? '' : '>'}{band.minScore}–{band.maxScore}%</span>
              </Box>
            ))}
          </Stack>
        </Box>}
        <Box sx={{ mt: "auto", pt: 2.5, borderTop: "1px solid #E4E8EA", display: "flex", flexDirection: "column", alignItems: "center", gap: 1.5 }}>
          <Button href={completionPath} variant="contained" disableElevation sx={{ bgcolor: GREEN, borderRadius: "6px", fontSize: 14, fontWeight: 600, minHeight: 48, width: "100%", maxWidth: 312, textTransform: "none", "&:hover": { bgcolor: "#014B53" } }}>Concluir</Button>
          <Link href="/locais" sx={{ color: GREEN, fontSize: 14, fontWeight: 600, textAlign: "center" }}>Consultar Centros de Atendimento</Link>
        </Box>
      </Box>
    </Box>
  );
}
