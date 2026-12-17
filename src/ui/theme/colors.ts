// Colour tokens (docs/ARCHITECTURE.md §5.5, docs/SCREEN_SPECIFICATIONS.md §5).
// Two layers: the raw palette, and semantic names mapped onto it.
// Components use the semantic `colors` only; a future theme would remap the same names.

export const palette = {
  neutral0: '#FFFFFF',
  neutral50: '#FAFAF7',
  neutral200: '#E3E5E1',
  neutral400: '#858C88',
  neutral500: '#6B726E',
  neutral600: '#5C635F',
  neutral900: '#1F2421',
  green600: '#0F7A4F',
  green700: '#0B6B43',
  green800: '#0B5E3D',
  red600: '#B42318',
} as const;

export const colors = {
  background: palette.neutral50,
  surface: palette.neutral0,
  // Decorative dividers only; not intended for input or control boundaries.
  border: palette.neutral200,
  // Text-input outlines. Meets the 3:1 non-text contrast minimum (WCAG 2.2 SC 1.4.11).
  inputBorder: palette.neutral400,
  textPrimary: palette.neutral900,
  textSecondary: palette.neutral600,
  accent: palette.green600,
  accentPressed: palette.green800,
  textOnAccent: palette.neutral0,
  error: palette.red600,
  success: palette.green700,
  // Inactive controls. WCAG 2.2 SC 1.4.3 exempts inactive components from contrast minimums.
  disabledBackground: palette.neutral200,
  disabledText: palette.neutral500,
} as const;

export type ColorToken = keyof typeof colors;
