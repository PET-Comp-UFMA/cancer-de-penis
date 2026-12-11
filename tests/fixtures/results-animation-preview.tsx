import { useState } from "react";
import { Button, Stack } from "@mui/material";
import ResultDashboard, { type ResultDomain } from "@/modules/instrumentos/presentation/ResultDashboard";
import type { FormResultBand } from "@/modules/instrumentos/domain/form-definitions";

// Synthetic values for animation behavior only; this fixture is not a clinical instrument.
const bands: FormResultBand[] = [
  { id: "low", minScore: 0, maxScore: 33, risk: "Risco baixo", description: "Faixa baixa.", color: "#015D67" },
  { id: "medium", minScore: 34, maxScore: 66, risk: "Risco médio", description: "Faixa média.", color: "#FFEE8D" },
  { id: "high", minScore: 67, maxScore: 100, risk: "Risco alto", description: "Faixa alta.", color: "#FF535B" },
];

function bandFor(percentage: number, color?: string): FormResultBand {
  const band = bands.find(({ minScore, maxScore }) => percentage >= minScore! && percentage <= maxScore!) ?? bands[2];
  return color ? { ...band, color } : band;
}

function makeDomain(id: string, name: string, percentage: number, color?: string): ResultDomain {
  return { id, name, percentage, band: bandFor(percentage, color), resultBands: bands };
}

const defaultDomains = [
  makeDomain("d56", "Domínio 56", 56),
  makeDomain("d96", "Domínio 96", 96),
  makeDomain("d0", "Domínio 0", 0),
  makeDomain("d100", "Domínio 100", 100),
];

export default function ResultsAnimationPreview() {
  const [domains, setDomains] = useState<ResultDomain[] | null>(null);
  const [revision, setRevision] = useState(0);

  function show(next: ResultDomain[]) {
    setDomains(next);
    setRevision((value) => value + 1);
  }

  return (
    <Stack spacing={2} sx={{ p: 3 }}>
      <Button onClick={() => show(defaultDomains)}>Mostrar 56/96/0/100</Button>
      <Button onClick={() => show([makeDomain("fraction", "Domínio fracionário", 37.5)])}>Mostrar fracionário</Button>
      <Button onClick={() => show([makeDomain("custom", "Domínio customizado", 56, "#663399")])}>Mostrar cor customizada</Button>
      <Button onClick={() => setDomains(null)}>Desmontar resultado</Button>
      {domains && <ResultDashboard key={revision} domains={domains} completionPath="/tela-avaliacao" />}
    </Stack>
  );
}
