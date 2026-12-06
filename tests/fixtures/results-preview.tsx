import { useState } from 'react';
import { Button, Stack } from '@mui/material';
import type { FormDefinition, FormResultBand } from '@/modules/instrumentos/domain/form-definitions';
import FormResult from '@/modules/instrumentos/presentation/FormResult';
import { useScoringSession } from '@/modules/instrumentos/presentation/ScoringSessionContext';
import { AdminPreviewProvider } from '@/shared/components/AdminPreviewContext';

// Synthetic UI examples only; these are not clinical instrument definitions.
const bands: FormResultBand[] = [
  { id: 'low', minScore: 0, maxScore: 33, risk: 'Risco baixo', description: 'Descrição de teste para a faixa baixa.' },
  { id: 'medium', minScore: 34, maxScore: 66, risk: 'Risco médio', description: 'Descrição de teste para a faixa média.' },
  { id: 'high', minScore: 67, maxScore: 100, risk: 'Risco alto', description: 'Descrição de teste para a faixa alta.' },
];
const question = { id: 'q', prompt: 'Exemplo', answerType: 'single-choice' as const, options: [{ id: 'no', label: 'Não', score: 0 }, { id: 'yes', label: 'Sim', score: 1 }] };
const names = ['Higiene e autocuidado', 'Sinais percebidos', 'Histórico de saúde'];
const definition: FormDefinition = {
  slug: 'exemplo', catalogKey: 'exemplo', title: 'Avaliação de teste', description: '', heroImage: '', authors: [],
  questions: [], resultBands: [], questionnaireStatus: 'ready',
  dimensions: names.map((name, i) => ({ id: `domain-${i}`, name, description: '', questions: [question], resultBands: i === 1 ? [
    { ...bands[0], maxScore: 20 }, { ...bands[1], minScore: 21, maxScore: 70 }, { ...bands[2], minScore: 71 },
  ] : bands })),
};

export default function ResultsPreview() {
  const { publishResult } = useScoringSession();
  const [form, setForm] = useState<FormDefinition | null>(null);
  const [revision, setRevision] = useState(1);
  const [admin, setAdmin] = useState(false);
  function show(percentages: number[], legacy = false) {
    if (legacy) {
      publishResult('exemplo', { publishedRevision: 1, score: 23, percentage: 23, band: bands[0] });
      setForm({ ...definition, dimensions: undefined, questions: [question], resultBands: bands });
    } else {
      publishResult('exemplo', { publishedRevision: 1, general: null, dimensions: definition.dimensions!.map((domain, i) => ({ id: domain.id, name: domain.name, description: '', score: percentages[i], percentage: percentages[i], band: domain.resultBands.find((band) => percentages[i] >= band.minScore! && percentages[i] <= band.maxScore!)! })) });
      setForm(definition);
    }
  }
  function showCustomColor() {
    const custom = { ...definition, dimensions: definition.dimensions!.map((domain) => ({ ...domain, resultBands: domain.resultBands.map((band) => ({ ...band, color: '#663399' })) })) };
    publishResult('exemplo', { publishedRevision: 1, general: null, dimensions: custom.dimensions.map((domain) => ({ id: domain.id, name: domain.name, description: '', score: 2, percentage: 2, band: domain.resultBands[0] })) });
    setForm(custom);
  }
  if (form) return <AdminPreviewProvider value={admin}><FormResult form={form} publishedRevision={revision} /></AdminPreviewProvider>;
  return <Stack sx={{ p: 3 }} spacing={2}>
    <Button onClick={() => show([2, 56, 96])}>Simular Figma</Button>
    <Button onClick={() => show([0, 50, 100])}>Simular extremos</Button>
    <Button onClick={() => show([12.6, 56, 96])}>Simular percentual fracionário</Button>
    <Button onClick={() => show([], true)}>Simular legado</Button>
    <Button onClick={() => setForm(definition)}>Sem respostas</Button>
    <Button onClick={() => { show([2, 56, 96]); setRevision(2); }}>Simular republicação</Button>
    <Button onClick={showCustomColor}>Simular cor personalizada</Button>
    <Button onClick={() => { setAdmin(true); show([2, 56, 96]); }}>Simular resultado admin</Button>
  </Stack>;
}
