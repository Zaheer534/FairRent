// Colour tokens (docs/ARCHITECTURE.md §5.5, docs/SCREEN_SPECIFICATIONS.md §5).
// Two layers: the raw palette, and semantic names mapped onto it.
// Components use the semantic `colors` only; a future theme would remap the same names.

export const palette = {
  neutral0: '#FFFFFF',
  neutral50: '#FAFAF7',
  neutral200: '#E3E5E1',
  neutral600: '#5C635F',
  neutral900: '#1F2421',
  green600: '#0F7A4F',
  green700: '#0B6B43',
  red600: '#B42318',
} as const;

export const colors = {
  background: palette.neutral50,
  surface: palette.neutral0,
  // Decorative dividers only; not intended for input or control boundaries.
  border: palette.neutral200,
  textPrimary: palette.neutral900,
  textSecondary: palette.neutral600,
  accent: palette.green600,
  textOnAccent: palette.neutral0,
  error: palette.red600,
  success: palette.green700,
} as const;

export type ColorToken = keyof typeof colors;
