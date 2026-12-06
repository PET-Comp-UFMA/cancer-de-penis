import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import KeyboardArrowUpRoundedIcon from "@mui/icons-material/KeyboardArrowUpRounded";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { FormDimension } from "../domain/types";
import { TEXT_LIMITS } from "../domain/limits";

const GREEN = "#015D67";
const TEXT = "#425466";
const BORDER = "#D9D9D9";

type DialogTarget =
  | { kind: "add" };

type InlineEdit = {
  id: string;
  kind: "add" | "legacy" | "rename";
  name: string;
  originalName: string;
  session: number;
};

export type FormDomainsStepProps = {
  domains: readonly FormDimension[];
  readOnly: boolean;
  legacyQuestionCount: number | null;
  legacyDomainName: string;
  onLegacyNameChange: (name: string) => void;
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onMove: (id: string, offset: -1 | 1) => void;
  onRemove: (id: string) => void;
};

export default function FormDomainsStep({
  domains,
  readOnly,
  legacyQuestionCount,
  legacyDomainName,
  onLegacyNameChange,
  onAdd,
  onRename,
  onMove,
  onRemove,
}: FormDomainsStepProps) {
  const [dialogTarget, setDialogTarget] = useState<DialogTarget | null>(null);
  const [dialogName, setDialogName] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [inlineEdit, setInlineEdit] = useState<InlineEdit | null>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const nextEditSession = useRef(0);
  const finishedEditSession = useRef<number | null>(null);
  const inlineEditSession = inlineEdit?.session;

  useEffect(() => {
    if (inlineEditSession === undefined) return;
    inlineInputRef.current?.focus();
    inlineInputRef.current?.select();
  }, [inlineEditSession]);

  const openDialog = (target: DialogTarget, name = "") => {
    setDialogTarget(target);
    setDialogName(name);
    setDialogError("");
  };

  const closeDialog = () => {
    setDialogTarget(null);
    setDialogError("");
  };

  const submitDialog = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = dialogName.trim();
    if (!name) {
      setDialogError("Informe o nome do domínio.");
      return;
    }
    if (name.length > TEXT_LIMITS.dimensionName) {
      setDialogError(`Use até ${TEXT_LIMITS.dimensionName} caracteres.`);
      return;
    }

    if (dialogTarget?.kind === "add") onAdd(name);
    closeDialog();
  };

  const startInlineEdit = (kind: InlineEdit["kind"], id: string, name: string) => {
    const session = nextEditSession.current + 1;
    nextEditSession.current = session;
    finishedEditSession.current = null;
    setInlineEdit({ id, kind, name, originalName: name, session });
  };

  const finishInlineEdit = (edit: InlineEdit, value: string, commit: boolean) => {
    if (finishedEditSession.current === edit.session) return;
    finishedEditSession.current = edit.session;
    setInlineEdit(null);
    if (!commit) {
      if (edit.kind === "rename") onRename(edit.id, edit.originalName);
      return;
    }

    const name = value.trim();
    if (!name || name.length > TEXT_LIMITS.dimensionName) return;
    if (edit.kind === "add") onAdd(name);
    if (edit.kind === "legacy") onLegacyNameChange(name);
    if (edit.kind === "rename") onRename(edit.id, name);
  };

  const hasLegacy = legacyQuestionCount !== null;
  const canAdd = !readOnly;
  const showPlaceholder = !readOnly && !hasLegacy && domains.length === 0;
  const dialogTitle = "Adicionar domínio";
  const dialogValidationError = !dialogName.trim() ? "Informe o nome do domínio." : dialogError;

  const renderLine = ({
    count,
    id,
    name,
    ordinal,
    editKind,
    editName,
    moveIndex,
    onDelete,
    lineError,
  }: {
    count: number;
    id: string;
    name: string;
    ordinal: number;
    editKind?: InlineEdit["kind"];
    editName?: string;
    moveIndex?: number;
    onDelete?: () => void;
    lineError?: string;
  }) => (
    <Card data-testid="dimension-card" key={id} sx={{ border: `1px solid ${BORDER}`, borderRadius: 1, boxShadow: "none" }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, "&:last-child": { pb: { xs: 2, sm: 2.5 } } }}>
        <Box sx={{ alignItems: "center", display: "grid", columnGap: { xs: 1, sm: 3 }, rowGap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr) auto", sm: "minmax(0, 1fr) auto auto" } }}>
          <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1.25, gridColumn: { xs: inlineEdit?.id === id ? "1 / -1" : "auto", sm: "auto" }, minWidth: 0 }}>
            <Box aria-hidden="true" sx={{ alignItems: "center", bgcolor: "#E7F0F0", borderRadius: "50%", color: GREEN, display: "flex", flexShrink: 0, fontSize: 13, fontWeight: 700, height: 32, justifyContent: "center", width: 32 }}>
              {String(ordinal).padStart(2, "0")}
            </Box>
            <Box sx={{ alignItems: "flex-start", display: "flex", flex: 1, gap: 0.5, minWidth: 0 }}>
              {inlineEdit?.id === id ? (
                <TextField
                  autoFocus
                  error={Boolean(
                    !inlineEdit.name.trim() || inlineEdit.name.length > TEXT_LIMITS.dimensionName,
                  )}
                  helperText={
                    !inlineEdit.name.trim()
                      ? "Informe o nome do domínio."
                      : inlineEdit.name.length > TEXT_LIMITS.dimensionName
                        ? `Use até ${TEXT_LIMITS.dimensionName} caracteres.`
                        : undefined
                  }
                  inputRef={inlineInputRef}
                  label="Nome do domínio"
                  onBlur={(event) => finishInlineEdit(inlineEdit, event.target.value, true)}
                  onChange={(event) => {
                    const name = event.target.value;
                    setInlineEdit({ ...inlineEdit, name });
                    if (inlineEdit.kind === "rename") onRename(inlineEdit.id, name);
                  }}
                  slotProps={{
                    htmlInput: {
                      maxLength: TEXT_LIMITS.dimensionName,
                      onKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          finishInlineEdit(inlineEdit, event.currentTarget.value, true);
                        }
                        if (event.key === "Escape") {
                          event.preventDefault();
                          finishInlineEdit(inlineEdit, inlineEdit.name, false);
                        }
                      },
                    },
                  }}
                  size="small"
                  sx={{ flex: 1, minWidth: 0, width: { xs: "100%", sm: "min(100%, 360px)" } }}
                  value={inlineEdit.name}
                />
              ) : (
                <Typography
                  aria-describedby={lineError ? `${id}-error` : undefined}
                  onDoubleClick={() => !readOnly && editKind && startInlineEdit(editKind, id, editName ?? "")}
                  sx={{ color: GREEN, cursor: !readOnly && editKind ? "text" : "default", fontSize: { xs: 15, sm: 16 }, fontWeight: 700, overflowWrap: "anywhere", whiteSpace: "normal" }}
                >
                  {name}
                </Typography>
              )}
              {lineError && inlineEdit?.id !== id && (
                <Typography color="error" id={`${id}-error`} role="alert" sx={{ fontSize: 12, mt: 0.25 }}>
                  {lineError}
                </Typography>
              )}
              {!readOnly && editKind && inlineEdit?.id !== id && (
                <Tooltip title="Renomear nome do domínio">
                  <IconButton
                    aria-label="Renomear nome do domínio"
                    onClick={() => startInlineEdit(editKind, id, editName ?? "")}
                    size="small"
                    sx={{ color: GREEN, flexShrink: 0, mt: -0.5 }}
                  >
                    <EditRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          </Box>
          <Chip label={`${count} ${count === 1 ? "pergunta" : "perguntas"}`} size="small" sx={{ bgcolor: "#EEF5F5", color: GREEN, fontSize: 12, fontWeight: 700 }} />
          {(!readOnly && moveIndex !== undefined && domains.length > 1 && Boolean(editName?.trim())) || Boolean(onDelete) ? (
            <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", justifyContent: "flex-end" }}>
              {!readOnly && moveIndex !== undefined && domains.length > 1 && Boolean(editName?.trim()) && (
                <>
                  <IconButton aria-label={`Mover domínio ${ordinal} para cima`} disabled={moveIndex === 0} onClick={() => onMove(id, -1)} size="small" sx={{ color: TEXT }}>
                    <KeyboardArrowUpRoundedIcon />
                  </IconButton>
                  <IconButton aria-label={`Mover domínio ${ordinal} para baixo`} disabled={moveIndex === domains.length - 1} onClick={() => onMove(id, 1)} size="small" sx={{ color: TEXT }}>
                    <KeyboardArrowDownRoundedIcon />
                  </IconButton>
                </>
              )}
              {onDelete && (
                <IconButton aria-label={`Remover domínio ${ordinal}`} onClick={onDelete} size="small" sx={{ color: TEXT, flexShrink: 0 }}>
                  <DeleteOutlineRoundedIcon />
                </IconButton>
              )}
            </Box>
          ) : null}
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <>
      <Card sx={{ border: 0, borderRadius: "8px", boxShadow: "0 2px 14px rgba(1, 93, 103, 0.05)", mb: 3 }}>
        <Box sx={{ alignItems: { xs: "stretch", sm: "center" }, borderBottom: `1px solid ${BORDER}`, display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2, justifyContent: "space-between", px: { xs: 2, sm: 3.5 }, py: 2.5 }}>
          <Box>
            <Typography component="h2" sx={{ color: GREEN, fontSize: { xs: 19, sm: 21 }, fontWeight: 700 }}>02 — Domínios de avaliação</Typography>
            <Typography sx={{ color: TEXT, fontSize: 13, mt: 0.5 }}>As perguntas ficam na próxima etapa.</Typography>
          </Box>
          {canAdd && <Button data-testid="add-dimension" disableElevation onClick={() => openDialog({ kind: "add" })} startIcon={<AddRoundedIcon />} variant="contained" sx={{ alignSelf: { xs: "flex-start", sm: "auto" }, bgcolor: GREEN, textTransform: "none", "&:hover": { bgcolor: "#014b53" } }}>Adicionar domínio</Button>}
        </Box>

        <Box sx={{ p: { xs: 2, sm: 3.5 } }}>
          <Stack spacing={1.5}>
        {hasLegacy && renderLine({ count: legacyQuestionCount, editKind: "legacy", editName: legacyDomainName, id: "legacy-domain", lineError: !readOnly && !legacyDomainName.trim() ? "Informe o nome do domínio existente antes de continuar." : undefined, name: legacyDomainName || "Domínio existente", ordinal: 1 })}
        {showPlaceholder && renderLine({ count: 0, editKind: "add", editName: "", id: "first-domain-placeholder", lineError: "Informe o nome do primeiro domínio.", name: "Primeiro domínio", ordinal: 1 })}
        {domains.map((domain, index) => {
          const ordinal = (hasLegacy ? 2 : 1) + index;
          return renderLine({ count: domain.questions.length, editKind: "rename", editName: domain.name, id: domain.id, moveIndex: index, name: domain.name, ordinal, onDelete: !readOnly && (hasLegacy || index > 0) ? () => onRemove(domain.id) : undefined });
        })}
          </Stack>
        </Box>
      </Card>

      <Dialog aria-labelledby="domain-dialog-title" fullWidth maxWidth="xs" onClose={closeDialog} open={dialogTarget !== null}>
        <Box component="form" onSubmit={submitDialog}>
          <DialogTitle id="domain-dialog-title">{dialogTitle}</DialogTitle>
          <DialogContent>
            <TextField autoFocus error={Boolean(dialogValidationError)} fullWidth helperText={dialogValidationError} slotProps={{ htmlInput: { maxLength: TEXT_LIMITS.dimensionName } }} label="Nome do domínio" onChange={(event) => { setDialogName(event.target.value); if (dialogError) setDialogError(""); }} sx={{ mt: 1 }} value={dialogName} />
          </DialogContent>
          <DialogActions>
            <Button onClick={closeDialog} sx={{ color: TEXT, textTransform: "none" }}>Cancelar</Button>
            <Button disabled={!dialogName.trim()} type="submit" variant="contained" sx={{ bgcolor: GREEN, textTransform: "none", "&:hover": { bgcolor: "#014b53" } }}>Salvar</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </>
  );
}
