import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import DragIndicatorRoundedIcon from "@mui/icons-material/DragIndicatorRounded";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import RemoveCircleOutlineRoundedIcon from "@mui/icons-material/RemoveCircleOutlineRounded";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useRouter } from "next/router";
import { ChangeEvent, useEffect, useId, useRef, useState } from "react";
import type { AuthUser } from "@/modules/auth/presentation/api";
import { getSession, logout } from "@/modules/auth/presentation/api";
import { AdminHeader } from "@/modules/admin/presentation/AdminChrome";
import { useLeaveGuard } from "@/shared/hooks/useLeaveGuard";
import { getDefaultResultBandColor, RESULT_BAND_COLORS } from "@/shared/lib/result-band-color";
import {
  createForm,
  duplicateForm,
  FormsApiError,
  getForm,
  saveFormDefinition,
  updateFormStatus,
  type FormDetail,
} from "./api";
import FormDomainsStep from "./FormDomainsStep";
import FormPagePreview from "./FormPagePreview";
import FormWizardProgress from "./FormWizardProgress";
import BandColorField from "./BandColorField";
import { applyBandColorDrafts, type BandColorDraft } from "./band-color-drafts";
import type { FormDefinition, FormDimension, FormQuestionType, FormResultBand } from "../domain/types";
import { definitionState, questionsComplete, resultBandsComplete } from "../domain/completeness";
import { cleanAuthorName } from "../domain/author-name";
import { TEXT_LIMITS } from "../domain/limits";
import { canEditForm } from "../domain/form-lifecycle";
import { normalizeStoredFormResultBands } from "../domain/normalize-result-bands";
import { addResultBand, removeResultBand, updateResultBandMax } from "./result-band-editor";
import { scoreScaleAvailable, scoreScaleRange } from "@/shared/lib/score-scale";
import { getResultDisplay, type ResultDisplay } from "@/shared/lib/result-display";

const GREEN = "#015D67";
const BACKGROUND = "#FAFCFC";
const TEXT = "#425466";
const BORDER = "#D9D9D9";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const LAST_STEP = 3;
type QuestionScope = Pick<FormDefinition, "questions" | "resultBands">;
const emptyScope: QuestionScope = { questions: [], resultBands: [] };

const id = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const emptyAlternative = () => ({ id: id("alternative"), label: "", score: null });
// Escala Likert de 5 pontos padrão (simétrica, -2 a +2): a forma mais usada e
// consistente para transformar respostas em valores numéricos, por
// orientação do responsável clínico. Pré-preenchida para reduzir divergência
// entre formulários; cada rótulo/pontuação continua editável por pergunta.
const likertDefaults = [
  { label: "Discordo totalmente", score: -2 },
  { label: "Discordo um pouco", score: -1 },
  { label: "Nem discordo, nem concordo", score: 0 },
  { label: "Concordo um pouco", score: 1 },
  { label: "Concordo totalmente", score: 2 },
];
const emptyQuestion = (type: FormQuestionType) => ({
  id: id("question"),
  prompt: "",
  type,
  alternatives: type === "likert"
    ? likertDefaults.map((preset) => ({ id: id("alternative"), ...preset }))
    : Array.from({ length: 2 }, emptyAlternative),
});
// Critério de classificação padrão (percentual sobre a amplitude total):
// até 33% Baixo, acima de 33% até 66% Médio, acima de 66% Alto — orientação do responsável
// clínico. minScore/maxScore são percentuais (0–100), não pontuação bruta.
const standardResultBands = () => [
  { id: id("band"), minScore: 0, maxScore: 33, risk: "Risco Baixo", description: "", color: RESULT_BAND_COLORS.low },
  { id: id("band"), minScore: 33, maxScore: 66, risk: "Risco Médio", description: "", color: RESULT_BAND_COLORS.medium },
  { id: id("band"), minScore: 66, maxScore: 100, risk: "Risco Alto", description: "", color: RESULT_BAND_COLORS.high },
];
const emptyDefinition = (): FormDefinition => ({
  schemaVersion: 1,
  title: "",
  description: "",
  imageDataUrl: null,
  authors: [{ id: id("author"), name: "", institution: "" }],
  questions: [],
  resultBands: [],
  dimensions: [],
  resultDisplay: "interpretation",
});

function resultDisplayOf(definition: FormDefinition): ResultDisplay {
  return getResultDisplay(definition.resultDisplay);
}

function maximumScopeScore(scope: QuestionScope): number | null {
  try {
    return scoreScaleRange(scope.questions.map((question) => question.alternatives.map((alternative) => alternative.score))).max;
  } catch {
    return null;
  }
}

// Author photos appear as small cards; downscale in the browser so the definition stays light.
function resizeImage(file: File, maxSize = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("IMAGE_UNREADABLE")); };
    image.src = url;
  });
}

function numberOrNull(value: string) {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// `maxLength` shows a "used/total" counter under the field's right corner.
function Input({ label, value, onChange, maxLength, errorMessage, disabled = false, multiline = false, required = false, type = "text", externalLabel = false, fieldHeight, multilineHeight }: {
  label: string; value: string; onChange: (value: string) => void; maxLength: number; errorMessage?: string; disabled?: boolean; multiline?: boolean; required?: boolean; type?: string; externalLabel?: boolean; fieldHeight?: number; multilineHeight?: number;
}) {
  const inputId = useId();
  const fieldError = disabled ? undefined : errorMessage;
  const invalid = Boolean(fieldError) || value.length > maxLength;
  const helper = (
    <Box component="span" sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, justifyContent: "space-between" }}>
      {fieldError && <span>{fieldError}</span>}
      <Box component="span" aria-live={value.length >= maxLength ? "polite" : "off"} sx={{ ml: "auto" }}>{value.length}/{maxLength}</Box>
    </Box>
  );
  const field = (
    <TextField
      id={inputId}
      disabled={disabled}
      error={invalid}
      fullWidth
      helperText={helper}
      label={externalLabel ? undefined : label}
      multiline={multiline}
      onChange={(event) => onChange(event.target.value)}
      required={required}
      size="small"
      slotProps={{ htmlInput: { maxLength }, formHelperText: { sx: { color: invalid || value.length >= maxLength ? "error.main" : TEXT, fontSize: 11, mt: 0.25, mx: 0.5 } } }}
      type={type}
      value={value}
      sx={{
        "& .MuiOutlinedInput-root": { alignItems: multiline ? "flex-start" : "center", borderRadius: "5px", bgcolor: "#fff", minHeight: fieldHeight },
        "& .MuiInputBase-inputMultiline": { minHeight: multilineHeight, padding: multilineHeight ? "14px" : undefined },
        "& .MuiInputLabel-root": { color: invalid ? "error.main" : TEXT, fontSize: 13 },
      }}
    />
  );
  if (!externalLabel) return field;
  return (
    <Box sx={{ width: "100%" }}>
      <Box component="label" htmlFor={inputId} sx={{ color: invalid ? "error.main" : TEXT, display: "block", fontSize: 12, fontWeight: 600, mb: 0.75 }}>{label}{required ? " *" : ""}</Box>
      {field}
    </Box>
  );
}

function boundError(value: number | null) {
  if (value === null) return "Informe o limite.";
  if (!Number.isFinite(value) || value < 0 || value > 100) return "Use de 0 a 100%.";
  if (!Number.isInteger(value)) return "Use um número inteiro.";
}

function bandFieldErrors({ minScore, maxScore, risk }: FormResultBand, index: number, total: number) {
  const zeroPointFirstBand = index === 0 && total > 1 && minScore === 0 && maxScore === 0;
  const inverted = minScore !== null && maxScore !== null && minScore >= maxScore && !zeroPointFirstBand;
  return {
    min: boundError(minScore) ?? (inverted ? "Use um valor menor que Até." : undefined),
    max: boundError(maxScore) ?? (inverted ? "Use um valor maior que De." : undefined),
    risk: risk.trim() ? undefined : "Informe o resultado.",
  };
}

export default function FormEditor({ formId, initialForm }: { user: AuthUser; formId?: string; initialForm?: FormDetail }) {
  const router = useRouter();
  const [definition, setDefinition] = useState<FormDefinition>(() => {
    const loaded = initialForm ? normalizeStoredFormResultBands(initialForm.definition) : emptyDefinition();
    return { ...loaded, resultDisplay: resultDisplayOf(loaded) };
  });
  // What the server last stored (or the untouched blank form); anything else is unsaved work.
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(definition));
  const [currentId, setCurrentId] = useState(formId ?? initialForm?.id ?? "");
  const [revision, setRevision] = useState(initialForm?.revision ?? 0);
  const [status, setStatus] = useState(initialForm?.status ?? "unpublished");
  const [csrfToken, setCsrfToken] = useState("");
  const [loading, setLoading] = useState(Boolean(formId && !initialForm));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [typeDialog, setTypeDialog] = useState(false);
  const [draggedQuestion, setDraggedQuestion] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [selectedDomainId, setSelectedDomainId] = useState("");
  const [legacyDomainName, setLegacyDomainName] = useState("");
  const pendingBandColors = useRef(new Map<string, BandColorDraft>());
  const [hasPendingBandColors, setHasPendingBandColors] = useState(false);
  const stepContent = useRef<HTMLFieldSetElement>(null);
  const domainSelectId = useId();
  const progressHintId = useId();
  const imageGuidanceId = useId();
  const leaveDialogId = useId();
  const shouldFocusStep = useRef(false);
  const readOnly = !canEditForm(status);
  const resultDisplay = resultDisplayOf(definition);
  const bandsDisabled = readOnly || resultDisplay === "score";
  const dimensions = definition.dimensions ?? [];
  // Stored bands without general questions are inactive metadata, not a scope.
  const hasLegacyContent = definition.questions.length > 0;
  const scopes = [
    ...(hasLegacyContent ? [{ id: "", name: "Questionário existente", questions: definition.questions, resultBands: definition.resultBands }] : []),
    ...dimensions,
  ];
  const activeScope = scopes.find((scope) => scope.id === selectedDomainId) ?? scopes[0];
  const { questions, resultBands } = activeScope ?? emptyScope;
  const scoreScaleUnavailable = resultDisplay === "interpretation" && !readOnly && questions.length > 0
    && questions.every((question) => question.alternatives.every((alternative) => alternative.score !== null && Number.isFinite(alternative.score)))
    && !scoreScaleAvailable(questions.map((question) => question.alternatives.map((alternative) => alternative.score)));
  const incompleteDomain = dimensions.some((domain) => !domain.name.trim() || !questionsComplete(domain, resultDisplay));
  const pendingLegacyName = legacyDomainName.trim().length > 0;
  const hasUnsavedChanges = !readOnly && (JSON.stringify(definition) !== savedSnapshot || pendingLegacyName || hasPendingBandColors);
  const leaveGuard = useLeaveGuard(hasUnsavedChanges, "Sair sem salvar? As alterações que você fez neste formulário serão perdidas.");

  useEffect(() => {
    if (shouldFocusStep.current) {
      shouldFocusStep.current = false;
      stepContent.current?.focus();
    }
  }, [step]);

  // Alerts render at the top of the editor; bring them into view.
  useEffect(() => {
    if (error || success) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [error, success]);

  useEffect(() => {
    let active = true;
    getSession().then((session) => active && setCsrfToken(session.csrfToken)).catch(() => undefined);
    if (!formId || initialForm) return () => { active = false; };
    const controller = new AbortController();
    getForm(formId, controller.signal).then((form) => {
      if (!active) return;
      const normalizedDefinition = normalizeStoredFormResultBands(form.definition);
      normalizedDefinition.resultDisplay = resultDisplayOf(normalizedDefinition);
      setDefinition(normalizedDefinition); setSavedSnapshot(JSON.stringify(normalizedDefinition)); setRevision(form.revision); setStatus(form.status); setCurrentId(form.id);
    }).catch((caught: unknown) => {
      if (!active || (caught instanceof DOMException && caught.name === "AbortError")) return;
      if (caught instanceof FormsApiError && caught.status === 401) {
        void router.replace("/admin/login?reason=expired");
        return;
      }
      setError(caught instanceof Error ? caught.message : "Não foi possível carregar o formulário.");
    }).finally(() => active && setLoading(false));
    return () => { active = false; controller.abort(); };
  }, [formId, initialForm, router]);

  async function withCsrf<T>(operation: (token: string) => Promise<T>) {
    let token = csrfToken || (await getSession()).csrfToken;
    try { return await operation(token); } catch (caught) {
      if ((caught as Error & { status?: number }).status !== 403) throw caught;
      token = (await getSession()).csrfToken; setCsrfToken(token); return operation(token);
    }
  }

  function showMutationError(caught: unknown) {
    if (caught instanceof FormsApiError && caught.status === 401) { void router.replace("/admin/login?reason=expired"); return; }
    if (caught instanceof FormsApiError && caught.status === 409) { setError(caught.message); return; }
    if (caught instanceof FormsApiError && (caught.status === 403 || caught.status === 405)) { setError("O servidor não permite esta operação."); return; }
    setError(caught instanceof Error ? caught.message : "Não foi possível concluir a operação.");
  }

  async function persist(nextStatus?: "published") {
    if (pendingLegacyName) {
      setError("Avance para associar as perguntas existentes ao domínio antes de salvar.");
      return null;
    }
    if (incompleteDomain) {
      setError("Preencha as perguntas de cada domínio ou remova os domínios incompletos antes de salvar.");
      return null;
    }
    const definitionToSave = applyBandColorDrafts(definition, pendingBandColors.current.values());
    if (definitionToSave !== definition) setDefinition(definitionToSave);
    pendingBandColors.current.clear();
    setHasPendingBandColors(false);
    setBusy(true); setError(""); setSuccess("");
    let formIdToSave = currentId;
    let createdNew = false;
    try {
      let nextRevision = revision;
      if (!formIdToSave) {
        const created = await withCsrf((token) => createForm(token, definitionToSave));
        formIdToSave = created.id; nextRevision = created.revision; setCurrentId(created.id); setRevision(created.revision);
        setSavedSnapshot(JSON.stringify(definitionToSave));
        createdNew = true;
        setStatus(created.status);
        setSuccess("Alterações salvas.");
      } else {
        const saved = await withCsrf((token) => saveFormDefinition(formIdToSave, definitionToSave, nextRevision, token));
        setRevision(saved.revision); setStatus(saved.status); setSuccess("Alterações salvas.");
        nextRevision = saved.revision;
        setSavedSnapshot(JSON.stringify(definitionToSave));
      }
      if (nextStatus) {
        const published = await withCsrf((token) => updateFormStatus(formIdToSave, "published", token, nextRevision));
        setStatus(published.status);
        await router.push("/admin/formularios");
        return formIdToSave;
      }
      if (createdNew) await router.replace(`/admin/formularios/${formIdToSave}`);
      return formIdToSave;
    } catch (caught) {
      showMutationError(caught);
      // Stay on this page so the warning remains visible; currentId already points at the created form.
      return null;
    } finally { setBusy(false); }
  }

  async function signOut() { try { const token = csrfToken || (await getSession()).csrfToken; await logout(token); await router.replace("/admin/login"); } catch { setError("Não foi possível sair."); } }
  function updateDefinition(patch: Partial<FormDefinition>) {
    setDefinition((current) => ({ ...current, ...patch }));
  }
  function updateScope(update: (scope: QuestionScope) => Partial<QuestionScope>) {
    if (!activeScope) return;
    setDefinition((current) => {
      if (!activeScope.id) return { ...current, ...update(current) };
      return {
        ...current,
        dimensions: current.dimensions?.map((domain) => domain.id === activeScope.id ? { ...domain, ...update(domain) } : domain),
      };
    });
  }

  function changeQuestion(questionId: string, update: (question: FormDefinition["questions"][number]) => FormDefinition["questions"][number]) {
    updateScope((scope) => ({ questions: scope.questions.map((question) => question.id === questionId ? update(question) : question) }));
  }

  function updateQuestion(questionId: string, patch: Partial<FormDefinition["questions"][number]>) {
    changeQuestion(questionId, (question) => ({ ...question, ...patch }));
  }

  function updateAlternative(questionId: string, alternativeId: string, patch: { label?: string; score?: number | null }) {
    changeQuestion(questionId, (question) => ({
      ...question,
      alternatives: question.alternatives.map((alternative) => alternative.id === alternativeId ? { ...alternative, ...patch } : alternative),
    }));
  }

  function removeQuestion(questionId: string) {
    updateScope((scope) => ({ questions: scope.questions.filter((question) => question.id !== questionId) }));
  }

  function moveQuestion(fromId: string, toId: string) {
    updateScope((scope) => {
      const reordered = [...scope.questions];
      const from = reordered.findIndex((question) => question.id === fromId);
      const to = reordered.findIndex((question) => question.id === toId);
      if (from < 0 || to < 0) return {};
      const [item] = reordered.splice(from, 1);
      reordered.splice(to, 0, item);
      return { questions: reordered };
    });
  }

  function updateBand(bandId: string, patch: Partial<FormDefinition["resultBands"][number]>) {
    if (patch.maxScore !== undefined && Object.keys(patch).length === 1) {
      updateScope((scope) => ({ resultBands: updateResultBandMax(scope.resultBands, bandId, patch.maxScore ?? null) }));
      return;
    }
    updateScope((scope) => ({ resultBands: scope.resultBands.map((band) => band.id === bandId ? { ...band, ...patch } : band) }));
  }

  function setBandColorDraft(scopeId: string, bandId: string, color: string | null) {
    const key = JSON.stringify([scopeId, bandId]);
    const wasPending = pendingBandColors.current.size > 0;
    if (color === null) pendingBandColors.current.delete(key);
    else pendingBandColors.current.set(key, { scopeId, bandId, color });
    const isPending = pendingBandColors.current.size > 0;
    if (wasPending !== isPending) setHasPendingBandColors(isPending);
  }

  function commitBandColor(scopeId: string, bandId: string, color: string) {
    setDefinition((current) => applyBandColorDrafts(current, [{ scopeId, bandId, color }]));
    setBandColorDraft(scopeId, bandId, null);
  }

  function addDomain(name: string) {
    const domain: FormDimension = { id: id("domain"), name, description: "", questions: [], resultBands: [] };
    setDefinition((current) => ({ ...current, dimensions: [...(current.dimensions ?? []), domain] }));
  }

  function renameDomain(domainId: string, name: string) {
    setDefinition((current) => ({
      ...current,
      dimensions: current.dimensions?.map((domain) => domain.id === domainId ? { ...domain, name } : domain),
    }));
  }

  function removeDomain(domainId: string) {
    setDefinition((current) => {
      const domains = current.dimensions;
      const hasExistingQuestionsOrBands = current.questions.length > 0 || current.resultBands.length > 0;
      if (!domains || (!hasExistingQuestionsOrBands && domains[0]?.id === domainId)) return current;
      return { ...current, dimensions: domains.filter((domain) => domain.id !== domainId) };
    });
  }

  function moveDomain(domainId: string, offset: -1 | 1) {
    setDefinition((current) => {
      const domains = current.dimensions;
      if (!domains) return current;
      const from = domains.findIndex((domain) => domain.id === domainId);
      const to = from + offset;
      if (from < 0 || to < 0 || to >= domains.length) return current;

      const reordered = [...domains];
      [reordered[from], reordered[to]] = [reordered[to], reordered[from]];
      return { ...current, dimensions: reordered };
    });
  }

  function changeStep(next: number) {
    shouldFocusStep.current = true;
    setStep(next);
  }

  function returnToForms() {
    leaveGuard.guard(() => router.push("/admin/formularios"));
  }

  function goToQuestions() {
    if (!readOnly) {
      const legacyDomain: FormDimension | null = hasLegacyContent ? {
        id: id("domain"),
        name: legacyDomainName.trim(),
        description: "",
        questions: definition.questions,
        resultBands: definition.resultBands,
      } : null;
      const questionDomains = legacyDomain ? [legacyDomain, ...dimensions] : dimensions;
      const withStarterQuestions = questionDomains.map((domain) => domain.questions.length > 0
        ? domain
        : { ...domain, questions: [emptyQuestion("two-options")] });

      if (legacyDomain) {
        updateDefinition({ questions: [], resultBands: [], dimensions: withStarterQuestions });
        setLegacyDomainName("");
        setSelectedDomainId(legacyDomain.id);
      } else if (dimensions.some((domain) => domain.questions.length === 0)) {
        updateDefinition({ dimensions: withStarterQuestions });
      }
    }
    setError("");
    changeStep(2);
  }

  // "Salvar e sair": leave only if the save went through (a failed save shows its warning instead).
  async function saveAndLeave() {
    const action = leaveGuard.pendingAction;
    leaveGuard.stay();
    if (await persist() && action) await action();
  }

  async function duplicate() {
    setBusy(true); setError(""); setSuccess("");
    try {
      const copy = await withCsrf((token) => duplicateForm(currentId, token));
      await router.push(`/admin/formularios/${copy.id}`);
    } catch (caught) {
      showMutationError(caught);
    } finally { setBusy(false); }
  }

  function setAuthorPhoto(authorId: string, imageDataUrl: string | null) {
    setDefinition((current) => ({ ...current, authors: current.authors.map((author) => author.id === authorId ? { ...author, imageDataUrl } : author) }));
  }

  function handleAuthorPhoto(authorId: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    if (!/^image\/(?:png|jpe?g|webp|gif)$/i.test(file.type)) { setError("Escolha uma imagem PNG, JPEG, WebP ou GIF."); return; }
    resizeImage(file).then((imageDataUrl) => setAuthorPhoto(authorId, imageDataUrl)).catch(() => setError("Não foi possível ler a imagem escolhida."));
  }

  function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return;
    if (!/^image\/(?:png|jpe?g|webp|gif)$/i.test(file.type)) { setError("Escolha uma imagem PNG, JPEG, WebP ou GIF."); return; }
    if (file.size > MAX_IMAGE_BYTES) { setError("A imagem deve ter aproximadamente no máximo 2 MB."); return; }
    const reader = new FileReader(); reader.onload = () => updateDefinition({ imageDataUrl: String(reader.result) }); reader.readAsDataURL(file);
  }

  // The next screen chooses how scores are presented. A complete zero-weight
  // question must be allowed through so the administrator can choose score mode.
  const pendingQuestionScopes = scopes.filter((scope) => !questionsComplete(scope, "score"));
  const pendingScaleScopes = resultDisplay === "interpretation" ? scopes.filter((scope) => !questionsComplete(scope, resultDisplay)) : [];
  const pendingBandScopes = resultDisplay === "interpretation" ? scopes.filter((scope) => !resultBandsComplete(scope)) : [];
  const stepsComplete = [
    Boolean(definition.title.trim()),
    scopes.length > 0 && dimensions.every((domain) => domain.name.trim()) && (!hasLegacyContent || readOnly || pendingLegacyName),
    scopes.length > 0 && pendingQuestionScopes.length === 0,
    scopes.length > 0 && pendingBandScopes.length === 0,
  ];
  const canPublish = definitionState(definition) === "complete";
  const pendingScopes = readOnly ? [] : step === LAST_STEP ? pendingBandScopes : pendingQuestionScopes;
  const otherPendingScopes = pendingScopes.filter((scope) => scope.id !== activeScope?.id);
  const activeResultsPending = pendingBandScopes.includes(activeScope);
  const showCoverageError = resultDisplay === "interpretation" && !readOnly && activeResultsPending && resultBands.length > 0
    && resultBands.every((band, index) => Object.values(bandFieldErrors(band, index, resultBands.length)).every((message) => !message));
  const showProgressHint = !readOnly && (step === LAST_STEP ? !canPublish : !stepsComplete[step]);
  const domainSelect = activeScope && (
    <TextField
      data-testid="dimension-select"
      id={domainSelectId}
      label="Domínio de avaliação"
      onChange={(event) => setSelectedDomainId(event.target.value)}
      select
      size="small"
      slotProps={{ select: { renderValue: () => activeScope.name } }}
      value={activeScope.id}
      sx={{ minWidth: { xs: "100%", sm: 220 }, maxWidth: "100%" }}
    >
      {scopes.map((scope, index) => {
        const pending = pendingScopes.includes(scope);
        const pendingId = `${domainSelectId}-pending-${index}`;
        return (
          <MenuItem key={scope.id} value={scope.id} aria-label={scope.name} aria-describedby={pending ? pendingId : undefined}>
            {scope.name}
            {pending && <Typography component="span" id={pendingId} sx={{ color: "error.main", fontSize: 12, ml: 1 }}>Pendente</Typography>}
          </MenuItem>
        );
      })}
    </TextField>
  );
  if (loading) return <Box sx={{ alignItems: "center", display: "flex", flex: 1, justifyContent: "center" }}><CircularProgress sx={{ color: GREEN }} /></Box>;

  return <Box sx={{ bgcolor: BACKGROUND, display: "flex", flex: 1, flexDirection: "column" }}>
    <AdminHeader loggingOut={false} onLogout={() => leaveGuard.guard(signOut)} />
    <Box component="main" data-testid="editor" sx={{ flex: 1, maxWidth: 1315, mx: "auto", px: { xs: 2, md: 3 }, py: { xs: 4, sm: 6 }, width: "100%" }}>
      <Box sx={{ mb: { xs: 3, sm: 5 }, textAlign: "center" }}>
        <Typography component="h1" sx={{ color: GREEN, fontSize: { xs: 28, sm: 40 }, fontWeight: 700, overflowWrap: "anywhere" }}>
          {currentId ? (definition.title || "Editar formulário") : "Novo Formulário"}
        </Typography>
        <FormWizardProgress step={step} completed={stepsComplete} />
      </Box>
      {error && <Alert onClose={() => setError("")} severity="error" sx={{ mb: 2 }}>{error}</Alert>}{success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}{readOnly && <Alert action={<Button color="inherit" disabled={busy} onClick={() => void duplicate()} size="small" startIcon={<ContentCopyRoundedIcon />} sx={{ textTransform: "none", whiteSpace: "nowrap" }}>Duplicar formulário</Button>} severity="info" sx={{ mb: 3 }}>Este formulário está publicado e somente leitura. Para editar, despublique-o na lista de formulários. Se preferir, duplique-o: a cópia poderá ser editada e publicada.</Alert>}
      <Box
        component="fieldset"
        disabled={busy}
        onDragStart={(event) => { if (busy) event.preventDefault(); }}
        ref={stepContent}
        tabIndex={-1}
        sx={{ border: 0, m: 0, minWidth: 0, p: 0, scrollMarginTop: 80 }}
      >
      {step === 0 && (
      <Card sx={{ border: 0, borderRadius: "8px", boxShadow: "0 2px 14px rgba(1, 93, 103, 0.05)", mb: 3 }}>
        <Box sx={{ px: { xs: 2, sm: 3.5 }, pt: { xs: 2.5, sm: 3.5 } }}><Typography component="h2" sx={{ color: GREEN, fontSize: { xs: 19, sm: 22 }, fontWeight: 700 }}>01 - Dados do Formulário</Typography></Box>
        <CardContent sx={{ p: { xs: 2, sm: 3.5 }, pt: { xs: 2.5, sm: 3 } }}>
          <Stack spacing={{ xs: 2.25, sm: 2.75 }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: definition.imageDataUrl ? "minmax(0, 1.65fr) minmax(0, 1fr)" : "minmax(0, 1fr)" }, gap: { xs: 2.25, md: 3.5 }, alignItems: "start" }}>
              <Stack spacing={{ xs: 2.25, sm: 2.75 }}>
                <Input
                  disabled={readOnly}
                  externalLabel
                  fieldHeight={71}
                  label="Nome do Formulário"
                  errorMessage={stepsComplete[0] ? undefined : "Informe o nome do formulário."}
                  maxLength={TEXT_LIMITS.title}
                  onChange={(value) => updateDefinition({ title: value })}
                  required
                  value={definition.title}
                />
                <Input
                  disabled={readOnly}
                  externalLabel
                  label="Descrição"
                  maxLength={TEXT_LIMITS.description}
                  multiline
                  multilineHeight={125}
                  onChange={(value) => updateDefinition({ description: value })}
                  value={definition.description}
                />
                <Stack spacing={1}>
                  <Typography id={imageGuidanceId} sx={{ color: TEXT, fontSize: 13 }}>
                    Prefira uma imagem de 1200 × 1000 px com o assunto centralizado. Limite de 2 MB.
                  </Typography>
                  <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: { xs: 1.5, sm: 2 } }}>
                    <Button
                      aria-describedby={imageGuidanceId}
                      component="label"
                      disabled={readOnly}
                      startIcon={<ImageOutlinedIcon />}
                      sx={{ bgcolor: GREEN, color: "#fff", textTransform: "none", "&:hover": { bgcolor: "#014b53" } }}
                    >
                      Adicionar imagem
                      <input accept="image/*" hidden onChange={handleImage} type="file" />
                    </Button>
                    {definition.imageDataUrl && (
                      <Box
                        component="img"
                        alt="Pré-visualização da imagem do formulário"
                        src={definition.imageDataUrl}
                        sx={{ borderRadius: 2, height: { xs: 56, sm: 82 }, objectFit: "cover", width: { xs: 72, sm: 140 } }}
                      />
                    )}
                  </Box>
                </Stack>
              </Stack>
              {definition.imageDataUrl && (
                <FormPagePreview title={definition.title} description={definition.description} image={definition.imageDataUrl} />
              )}
            </Box>
            <Box><Typography sx={{ color: TEXT, fontSize: 15, fontWeight: 700, mb: 1.25 }}>Autores do Formulário</Typography>{definition.authors.map((author, index) => <Box key={author.id} sx={{ alignItems: "start", display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", sm: "auto 1fr 1fr auto" }, mb: 1.5 }}><Box sx={{ alignItems: "center", display: "flex", flexDirection: "column", gap: 0.25, mt: { xs: 0, sm: 2.5 } }}><Tooltip title={readOnly ? "" : author.imageDataUrl ? "Trocar foto" : "Adicionar foto"}><span><IconButton aria-label={`Foto do autor ${index + 1}`} component="label" disabled={readOnly} sx={{ p: 0 }}><Avatar alt={author.name} src={author.imageDataUrl ?? undefined} sx={{ bgcolor: "#E7F0F0", color: GREEN, height: 52, width: 52 }}><PhotoCameraOutlinedIcon /></Avatar><input accept="image/*" hidden onChange={(event) => handleAuthorPhoto(author.id, event)} type="file" /></IconButton></span></Tooltip>{author.imageDataUrl && !readOnly && <Button onClick={() => setAuthorPhoto(author.id, null)} size="small" sx={{ color: TEXT, fontSize: 10, minWidth: 0, p: 0, textTransform: "none" }}>Remover</Button>}</Box><Input disabled={readOnly} externalLabel fieldHeight={71} label="Nome do Autor" maxLength={TEXT_LIMITS.authorName} onChange={(value) => updateDefinition({ authors: definition.authors.map((item) => item.id === author.id ? { ...item, name: cleanAuthorName(value) } : item) })} value={author.name} /><Input disabled={readOnly} externalLabel fieldHeight={71} label="Instituição" maxLength={TEXT_LIMITS.institution} onChange={(value) => updateDefinition({ authors: definition.authors.map((item) => item.id === author.id ? { ...item, institution: value } : item) })} value={author.institution} /><IconButton aria-label={`Remover autor ${index + 1}`} disabled={readOnly || definition.authors.length === 1} onClick={() => updateDefinition({ authors: definition.authors.filter((item) => item.id !== author.id) })} sx={{ justifySelf: { xs: "start", sm: "auto" }, mt: { xs: 0, sm: 3 } }}><RemoveCircleOutlineRoundedIcon /></IconButton></Box>)}<Button disabled={readOnly} onClick={() => updateDefinition({ authors: [...definition.authors, { id: id("author"), name: "", institution: "" }] })} startIcon={<AddRoundedIcon />} sx={{ color: GREEN, textTransform: "none" }}>Adicionar autor</Button></Box>
          </Stack>
        </CardContent>
      </Card>
      )}
      {step === 1 && (
        <FormDomainsStep
          domains={dimensions}
          readOnly={readOnly}
          legacyQuestionCount={hasLegacyContent ? definition.questions.length : null}
          legacyDomainName={legacyDomainName}
          onLegacyNameChange={setLegacyDomainName}
          onAdd={addDomain}
          onRename={renameDomain}
          onRemove={removeDomain}
          onMove={moveDomain}
        />
      )}
      {step === 2 && (
      <Card data-testid="questions-step" sx={{ border: 0, borderRadius: "8px", boxShadow: "0 2px 14px rgba(1, 93, 103, 0.05)", mb: 3, overflow: "hidden" }}>
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { md: "center" }, justifyContent: "space-between", borderBottom: `1px solid ${BORDER}`, gap: 2, px: { xs: 2, sm: 3.5 }, py: 2.5 }}>
          <Box>
            <Typography component="h2" sx={{ color: GREEN, fontSize: { xs: 18, sm: 22 }, fontWeight: 700 }}>03 — Perguntas por domínio</Typography>
            <Typography sx={{ color: TEXT, fontSize: 13, mt: 0.5 }}>Preencha as perguntas de cada domínio para avançar.</Typography>
          </Box>
          {domainSelect}
          <Button data-testid="add-question" disabled={readOnly || !activeScope} onClick={() => setTypeDialog(true)} startIcon={<AddRoundedIcon />} sx={{ bgcolor: GREEN, color: "#fff", flexShrink: 0, px: 2.25, textTransform: "none", "&:hover": { bgcolor: "#014b53" } }}>Adicionar pergunta</Button>
        </Box>
        <Box sx={{ p: { xs: 2, sm: 3.5 } }}>
          {!readOnly && questions.length === 0 && (
            <Typography sx={{ color: "error.main", fontSize: 13 }}>Adicione pelo menos uma pergunta neste domínio.</Typography>
          )}
          <Stack spacing={2}>
            {questions.map((question, questionIndex) => (
              <Card
                data-testid="question-card"
                draggable={!readOnly}
                key={question.id}
                onDragOver={(event) => event.preventDefault()}
                onDragStart={() => setDraggedQuestion(question.id)}
                onDrop={() => { if (draggedQuestion) moveQuestion(draggedQuestion, question.id); setDraggedQuestion(null); }}
                sx={{ border: `1px solid ${BORDER}`, borderRadius: "7px", boxShadow: "none", minWidth: 0 }}
              >
                <CardContent sx={{ minWidth: 0, p: { xs: 2, sm: 3 }, "&:last-child": { pb: { xs: 2, sm: 3 } } }}>
                  <Box sx={{ alignItems: "center", display: "grid", gap: 1.25, gridTemplateColumns: "auto auto minmax(0, 1fr) auto", mb: 2.5 }}>
                    <DragIndicatorRoundedIcon aria-label="Arraste para reordenar" sx={{ color: GREEN, cursor: readOnly ? "default" : "grab" }} />
                    <Typography sx={{ color: GREEN, fontWeight: 700 }}>{questionIndex + 1}.</Typography>
                    <Box sx={{ minWidth: 0 }}>
                      <Input
                        disabled={readOnly}
                        label="Pergunta"
                        maxLength={TEXT_LIMITS.question}
                        errorMessage={question.prompt.trim() ? undefined : "Informe o enunciado da pergunta."}
                        onChange={(value) => updateQuestion(question.id, { prompt: value })}
                        value={question.prompt}
                      />
                    </Box>
                    <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 0.25, justifyContent: "flex-end", minWidth: 0 }}>
                      <Button aria-label={`Mover pergunta ${questionIndex + 1} para cima`} disabled={readOnly || questionIndex === 0} onClick={() => moveQuestion(question.id, questions[questionIndex - 1].id)} size="small" sx={{ color: GREEN, minWidth: 28, p: 0 }}>↑</Button>
                      <Button aria-label={`Mover pergunta ${questionIndex + 1} para baixo`} disabled={readOnly || questionIndex === questions.length - 1} onClick={() => moveQuestion(question.id, questions[questionIndex + 1].id)} size="small" sx={{ color: GREEN, minWidth: 28, p: 0 }}>↓</Button>
                      <IconButton aria-label={`Excluir pergunta ${questionIndex + 1}`} disabled={readOnly} onClick={() => removeQuestion(question.id)} size="small"><DeleteOutlineRoundedIcon /></IconButton>
                    </Box>
                  </Box>
                  <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) 120px 40px" }, mb: 1 }}>
                    <Typography sx={{ color: TEXT, fontSize: 12, fontWeight: 700 }}>Alternativas</Typography>
                    <Typography sx={{ color: TEXT, display: { xs: "none", md: "block" }, fontSize: 12, fontWeight: 700 }}>Pontuação</Typography>
                  </Box>
                  <Stack spacing={1}>
                    {question.alternatives.map((alternative) => {
                      const missingScore = !readOnly && (alternative.score === null || !Number.isFinite(alternative.score));
                      return (
                        <Box key={alternative.id} sx={{ alignItems: "start", display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) 120px 40px" } }}>
                          <Input
                            disabled={readOnly}
                            label="Texto da alternativa"
                            maxLength={TEXT_LIMITS.alternative}
                            errorMessage={alternative.label.trim() ? undefined : "Informe o texto da alternativa."}
                            onChange={(value) => updateAlternative(question.id, alternative.id, { label: value })}
                            value={alternative.label}
                          />
                          <TextField
                            disabled={readOnly}
                            error={missingScore}
                            fullWidth
                            helperText={missingScore ? "Informe a pontuação." : undefined}
                            label="Pontuação"
                            onChange={(event) => updateAlternative(question.id, alternative.id, { score: numberOrNull(event.target.value) })}
                            size="small"
                            type="number"
                            value={alternative.score ?? ""}
                            sx={{ "& .MuiOutlinedInput-root": { bgcolor: "#fff" }, "& input": { minWidth: 0 } }}
                          />
                          <IconButton aria-label="Excluir alternativa" disabled={readOnly || question.alternatives.length <= (question.type === "likert" ? 3 : 2)} onClick={() => updateQuestion(question.id, { alternatives: question.alternatives.filter((item) => item.id !== alternative.id) })} sx={{ color: TEXT, justifySelf: { xs: "flex-end", md: "center" } }}><DeleteOutlineRoundedIcon /></IconButton>
                        </Box>
                      );
                    })}
                  </Stack>
                  <Button disabled={readOnly} onClick={() => updateQuestion(question.id, { alternatives: [...question.alternatives, emptyAlternative()] })} startIcon={<AddRoundedIcon />} sx={{ color: GREEN, mt: 1.5, px: 0, textTransform: "none" }}>Adicionar alternativa</Button>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Box>
      </Card>
      )}
      {step === LAST_STEP && (
      <Card data-testid="results-step" sx={{ border: 0, borderRadius: "8px", boxShadow: "0 2px 14px rgba(1, 93, 103, 0.05)", mb: 3 }}>
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, flexWrap: "wrap", alignItems: { md: "center" }, justifyContent: "space-between", borderBottom: `1px solid ${BORDER}`, gap: 2, px: { xs: 2, sm: 3.5 }, py: 2.5 }}>
          <Box sx={{ flex: { md: "1 1 220px" } }}>
            <Typography component="h2" sx={{ color: GREEN, fontSize: { xs: 18, sm: 22 }, fontWeight: 700 }}>04 — Resultados</Typography>
            <Typography sx={{ color: TEXT, fontSize: 13, mt: 0.5 }}>
              {resultDisplay === "score" ? "Exiba a pontuação obtida em cada domínio ao finalizar a avaliação." : "Configure as faixas que serão exibidas ao finalizar a avaliação."}
            </Typography>
          </Box>
          {domainSelect}
          <TextField
            data-testid="result-display-select"
            disabled={readOnly}
            label="Exibição do resultado"
            onChange={(event) => updateDefinition({ resultDisplay: event.target.value as ResultDisplay })}
            select
            size="small"
            value={resultDisplay}
            sx={{ minWidth: { xs: "100%", sm: 280 }, maxWidth: "100%" }}
          >
            <MenuItem value="interpretation">Mostrar faixa e intervalo de valores</MenuItem>
            <MenuItem value="score">Mostrar Pontuação</MenuItem>
          </TextField>
          {resultDisplay === "interpretation" && <Button
            data-testid="add-band"
            disabled={bandsDisabled || !activeScope}
            onClick={() => updateScope((scope) => ({ resultBands: addResultBand(scope.resultBands, () => ({ id: id("band"), minScore: null, maxScore: null, risk: "", description: "", color: RESULT_BAND_COLORS.neutral })) }))}
            startIcon={<AddRoundedIcon />}
            sx={{ bgcolor: GREEN, color: "#fff", flexShrink: 0, px: 2.25, textTransform: "none", "&:hover": { bgcolor: "#014b53" }, "&.Mui-disabled": { bgcolor: "#E4E8EA", color: "#667085" } }}
          >
            Adicionar faixa
          </Button>}
        </Box>
        <Box sx={{ p: { xs: 2, sm: 3.5 } }}>
          {scoreScaleUnavailable && <Alert severity="error" sx={{ mb: 2 }}>Estas pontuações não permitem calcular um percentual. Selecione “Mostrar Pontuação” ou revise os pesos das alternativas deste domínio.</Alert>}
          {resultDisplay === "score" && (
            <Stack spacing={1.5}>
              {scopes.map((scope) => {
                const maximum = maximumScopeScore(scope);
                return (
                  <Box key={scope.id || "legacy"} sx={{ border: `1px solid ${BORDER}`, borderRadius: "6px", p: 2 }}>
                    <Typography sx={{ color: GREEN, fontWeight: 700 }}>{scope.name}</Typography>
                    <Typography sx={{ color: TEXT, fontSize: 13, mt: 0.5 }}>
                      Máximo: {maximum === null ? "—" : `${maximum} ${maximum === 1 ? "ponto" : "pontos"}`} · {scope.questions.length} {scope.questions.length === 1 ? "pergunta" : "perguntas"}
                    </Typography>
                  </Box>
                );
              })}
            </Stack>
          )}
          {resultDisplay === "interpretation" && <Box component="fieldset" disabled={bandsDisabled} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
          {resultDisplay === "interpretation" && <Typography sx={{ color: TEXT, fontSize: 12, mb: 2 }}>As faixas usam a escala de 0 a 100%. O sistema normaliza a pontuação de cada domínio para essa escala.</Typography>}
          {!bandsDisabled && resultBands.length === 0 && (
            <Typography sx={{ color: "error.main", fontSize: 13 }}>Adicione pelo menos uma faixa neste domínio.</Typography>
          )}
          {showCoverageError && (
            <Typography sx={{ color: "error.main", fontSize: 13, mb: 2 }}>As faixas devem cobrir de 0 a 100%, sem lacunas ou sobreposições.</Typography>
          )}
          {resultBands.length > 0 && (
            <Box sx={{ display: { xs: "none", lg: "grid" }, gap: 1.5, gridTemplateColumns: "minmax(180px, 1fr) minmax(140px, .8fr) minmax(180px, 1.4fr) 112px 48px", mb: 1, px: 2 }}>
              <Typography sx={{ color: TEXT, fontSize: 12, fontWeight: 700 }}>Faixa (%)</Typography>
              <Typography sx={{ color: TEXT, fontSize: 12, fontWeight: 700 }}>Resultado</Typography>
              <Typography sx={{ color: TEXT, fontSize: 12, fontWeight: 700 }}>Descrição</Typography>
              <Typography sx={{ color: TEXT, fontSize: 12, fontWeight: 700 }}>Cor</Typography>
              <Typography sx={{ color: TEXT, fontSize: 12, fontWeight: 700 }}>Ações</Typography>
            </Box>
          )}
          <Stack spacing={1.5}>
            {resultBands.map((band, index) => {
              const errors = bandsDisabled ? undefined : bandFieldErrors(band, index, resultBands.length);
              const bandColor = band.color ?? getDefaultResultBandColor(band.risk);
              return (
                <Box data-testid="result-band" key={band.id} sx={{ border: `1px solid ${BORDER}`, borderRadius: "6px", display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(180px, 1fr) minmax(140px, .8fr) minmax(180px, 1.4fr) 112px 48px" }, p: { xs: 1.5, sm: 2 } }}>
                  <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
                    <TextField
                      disabled
                      error={Boolean(errors?.min)}
                      helperText={errors?.min}
                      slotProps={{ htmlInput: { min: 0, max: 100, step: 1 } }}
                      label={index === 0 ? "De (%)" : "Acima de (%)"}
                      size="small"
                      type="number"
                      value={band.minScore ?? ""}
                    />
                    <TextField
                      disabled={bandsDisabled || index === resultBands.length - 1}
                      error={Boolean(errors?.max)}
                      helperText={errors?.max}
                      slotProps={{ htmlInput: { min: 0, max: 100, step: 1 } }}
                      label="Até (%)"
                      onChange={(event) => updateBand(band.id, { maxScore: numberOrNull(event.target.value) })}
                      size="small"
                      type="number"
                      value={band.maxScore ?? ""}
                    />
                  </Box>
                  <Input disabled={bandsDisabled} label="Resultado/Risco" maxLength={TEXT_LIMITS.risk} errorMessage={errors?.risk} onChange={(value) => updateBand(band.id, { risk: value })} value={band.risk} />
                  <Input disabled={bandsDisabled} label="Descrição (opcional)" maxLength={TEXT_LIMITS.bandDescription} multiline onChange={(value) => updateBand(band.id, { description: value })} value={band.description} />
                  <BandColorField
                    key={`${activeScope.id}:${band.id}`}
                    disabled={bandsDisabled || busy}
                    label={`Cor da faixa ${index + 1}`}
                    color={bandColor}
                    onDraftChange={(color) => setBandColorDraft(activeScope.id, band.id, color)}
                    onCommit={(color) => commitBandColor(activeScope.id, band.id, color)}
                  />
                  <IconButton aria-label={`Excluir faixa ${index + 1}`} disabled={bandsDisabled} onClick={() => updateScope((scope) => ({ resultBands: removeResultBand(scope.resultBands, band.id) }))} sx={{ alignSelf: { xs: "flex-start", md: "center" }, color: TEXT, justifySelf: { xs: "flex-start", md: "center" } }}><DeleteOutlineRoundedIcon /></IconButton>
                </Box>
              );
            })}
          </Stack>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "flex-start", mt: 2 }}>
            <Button disabled={bandsDisabled || !activeScope} onClick={() => updateScope(() => ({ resultBands: standardResultBands() }))} sx={{ border: `1px solid ${GREEN}`, color: GREEN, textTransform: "none" }}>Preencher faixas padrão (Baixo/Médio/Alto)</Button>
          </Box>
          </Box>}
        </Box>
      </Card>
      )}
      </Box>
      {showProgressHint && (
        <Typography id={progressHintId} sx={{ color: "error.main", fontSize: 13, mb: 1, overflowWrap: "anywhere", textAlign: { sm: "right" } }}>
          {step === LAST_STEP && pendingScaleScopes.length > 0 ? `Revise a configuração do resultado em ${pendingScaleScopes.map((scope) => scope.name).join(", ")}.` : step === LAST_STEP && resultDisplay === "interpretation" ? "Complete as faixas de resultado para publicar." : "Resolva as pendências para avançar."}
          {step >= 2 && otherPendingScopes.length > 0 && ` Pendências em ${otherPendingScopes.map((scope) => scope.name).join(", ")}.`}
        </Typography>
      )}
      <Box sx={{ alignItems: "flex-start", display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2, pb: 3, pt: 1 }}>
        {step === LAST_STEP && (
          <Button
            disabled={busy}
            onClick={returnToForms}
            sx={{ alignSelf: "flex-start", border: `1px solid ${GREEN}`, color: GREEN, flexShrink: 0, textTransform: "none" }}
          >
            Voltar para Meus Formulários
          </Button>
        )}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "flex-end", ml: "auto" }}>
          <Button
            data-testid="back-form"
            disabled={busy}
            onClick={step === 0 ? returnToForms : () => changeStep(step - 1)}
            sx={{ border: `1px solid ${GREEN}`, color: GREEN, minWidth: 112, textTransform: "none" }}
          >
            {step === 0 ? "Voltar" : "Etapa Anterior"}
          </Button>
          {step < LAST_STEP ? (
            <Button
              aria-describedby={showProgressHint ? progressHintId : undefined}
              data-testid="next-step"
              disabled={busy || (!readOnly && !stepsComplete[step])}
              onClick={() => step === 1 ? goToQuestions() : changeStep(step + 1)}
              sx={{ bgcolor: GREEN, color: "#fff", minWidth: 160, textTransform: "none", "&:hover": { bgcolor: "#014b53" }, "&.Mui-disabled": { bgcolor: "#B9C9CA", color: "#fff" } }}
            >
              Próxima Etapa
            </Button>
          ) : (
            <>
              <Button data-testid="save-form" disabled={busy || readOnly || !definition.title.trim() || incompleteDomain} onClick={() => void persist()} sx={{ bgcolor: GREEN, color: "#fff", minWidth: 160, textTransform: "none", "&:hover": { bgcolor: "#014b53" } }}>
                {busy ? "Salvando..." : "Salvar alterações"}
              </Button>
              <Button aria-describedby={showProgressHint ? progressHintId : undefined} data-testid="publish-form" disabled={busy || readOnly || !canPublish} onClick={() => void persist("published")} sx={{ bgcolor: GREEN, color: "#fff", minWidth: 170, textTransform: "none", "&:hover": { bgcolor: "#014b53" }, "&.Mui-disabled": { bgcolor: "#B9C9CA", color: "#fff" } }}>
                Publicar formulário
              </Button>
            </>
          )}
        </Box>
      </Box>
    </Box>
    <Dialog data-testid="question-type-dialog" onClose={() => setTypeDialog(false)} open={typeDialog} slotProps={{ paper: { sx: { borderRadius: "9px", maxWidth: 440, p: { xs: 3, sm: 4 }, position: "relative", width: "100%" } } }}>
      <IconButton aria-label="Fechar" onClick={() => setTypeDialog(false)} sx={{ position: "absolute", right: 16, top: 16 }}>
        <Box alt="" component="img" src="/fechar.svg" sx={{ height: 20, width: 20 }} />
      </IconButton>
      <Typography component="h2" sx={{ color: GREEN, fontSize: { xs: 20, sm: 22 }, fontWeight: 600, mb: 1, pr: 4 }}>
        Adicionar Pergunta
      </Typography>
      <Typography sx={{ color: TEXT, fontSize: 13, mb: 3 }}>
        Selecione o tipo de pergunta que deseja adicionar
      </Typography>
      <Stack spacing={2}>
        {[
          { type: "two-options" as const, title: "Duas Opções", description: "padrão de duas opções, podendo adicionar alternativas." },
          { type: "likert" as const, title: "Escala Likert", description: "padrão com escala de concordância editável." },
        ].map((option) => (
          <Box
            component="button"
            key={option.type}
            onClick={() => { updateScope((scope) => ({ questions: [...scope.questions, emptyQuestion(option.type)] })); setTypeDialog(false); }}
            sx={{ alignItems: "center", background: "none", border: `1px solid ${BORDER}`, borderRadius: "6px", cursor: "pointer", display: "flex", justifyContent: "space-between", p: 2, textAlign: "left", width: "100%", "&:hover": { borderColor: GREEN } }}
          >
            <Box>
              <Typography sx={{ color: GREEN, fontSize: 15, fontWeight: 700 }}>{option.title}</Typography>
              <Typography sx={{ color: TEXT, fontSize: 12, mt: 0.5 }}>{option.description}</Typography>
            </Box>
            <ChevronRightRoundedIcon sx={{ color: GREEN, flexShrink: 0 }} />
          </Box>
        ))}
      </Stack>
    </Dialog>
    <Dialog aria-labelledby={leaveDialogId} aria-describedby={`${leaveDialogId}-description`} data-testid="leave-dialog" onClose={leaveGuard.stay} open={leaveGuard.leaveRequested} slotProps={{ paper: { sx: { borderRadius: "12px", maxWidth: 600, p: { xs: 3, sm: 4 }, width: "100%" } } }}>
      <Typography id={leaveDialogId} component="h2" sx={{ color: GREEN, fontSize: { xs: 22, sm: 26 }, fontWeight: 700, mb: 2 }}>Sair sem salvar?</Typography>
      <Typography id={`${leaveDialogId}-description`} sx={{ color: TEXT, fontSize: 17, mb: 3.5 }}>Você fez alterações neste formulário que ainda não foram salvas. Se sair agora, elas serão perdidas. Você pode salvar antes de sair.</Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "flex-end" }}>
        <Button onClick={leaveGuard.stay} sx={{ border: `1px solid ${GREEN}`, borderRadius: "5px", color: GREEN, px: 2.5, textTransform: "none", fontWeight: 700 }}>Continuar editando</Button>
        <Button onClick={() => void leaveGuard.leave()} sx={{ border: "1px solid #D32F2F", borderRadius: "5px", color: "#D32F2F", px: 2.5, textTransform: "none", fontWeight: 700 }}>Sair sem salvar</Button>
        <Button disabled={busy} onClick={() => void saveAndLeave()} sx={{ bgcolor: GREEN, borderRadius: "5px", color: "#fff", px: 2.5, textTransform: "none", fontWeight: 700, "&:hover": { bgcolor: "#014b53" } }}>{busy ? "Salvando..." : "Salvar e sair"}</Button>
      </Box>
    </Dialog>
  </Box>;
}
