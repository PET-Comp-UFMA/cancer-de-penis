import { useEffect, useId, useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { isResultBandColor } from '@/shared/lib/result-band-color';

type Props = {
  color: string;
  label: string;
  disabled: boolean;
  onDraftChange: (color: string | null) => void;
  onCommit: (color: string) => void;
};

export default function BandColorField({ color, label, disabled, onDraftChange, onCommit }: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const frame = useRef<number | null>(null);
  const latestColor = useRef(color.toUpperCase());
  const [preview, setPreview] = useState({ base: color.toUpperCase(), value: color.toUpperCase() });
  const displayedColor = preview.base === color.toUpperCase() ? preview.value : color.toUpperCase();

  useEffect(() => {
    const normalized = color.toUpperCase();
    latestColor.current = normalized;
    if (inputRef.current && inputRef.current.value !== normalized.toLowerCase()) inputRef.current.value = normalized.toLowerCase();
  }, [color]);

  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);

  function previewColor(value: string) {
    if (disabled || !isResultBandColor(value)) return;
    const normalized = value.toUpperCase();
    latestColor.current = normalized;
    onDraftChange(normalized === color.toUpperCase() ? null : normalized);
    if (frame.current === null) frame.current = requestAnimationFrame(() => {
      frame.current = null;
      setPreview({ base: color.toUpperCase(), value: latestColor.current });
    });
  }

  return (
    <Box sx={{ width: 112, maxWidth: '100%' }}>
      <Box sx={{ border: '1px solid #BFC3C8', borderRadius: '4px', position: 'relative', px: 1, py: 1, bgcolor: '#fff' }}>
        <Box component="label" htmlFor={inputId} sx={{ position: 'absolute', top: -9, left: 8, px: 0.5, bgcolor: '#fff', color: '#425466', fontSize: 11 }}>Cor</Box>
        <Box
          component="input"
          ref={inputRef}
          id={inputId}
          aria-label={label}
          aria-describedby={`${inputId}-value`}
          type="color"
          disabled={disabled}
          defaultValue={color.toLowerCase()}
          onInput={(event) => previewColor(event.currentTarget.value)}
          onBlur={(event) => {
            const value = event.currentTarget.value.toUpperCase();
            if (!disabled && isResultBandColor(value) && value !== color.toUpperCase()) onCommit(value);
            else if (!disabled) onDraftChange(null);
          }}
          sx={{ display: 'block', width: '100%', height: 23, p: 0, border: 0, bgcolor: 'transparent', cursor: disabled ? 'default' : 'pointer', '&:focus-visible': { outline: '2px solid #015D67', outlineOffset: 2 } }}
        />
      </Box>
      <Typography id={`${inputId}-value`} sx={{ mt: 0.5, fontSize: 11, color: '#425466', textAlign: 'center' }}>{displayedColor}</Typography>
    </Box>
  );
}
