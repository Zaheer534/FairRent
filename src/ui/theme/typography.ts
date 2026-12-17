import type { TextStyle } from 'react-native';

// Typography variants (docs/ARCHITECTURE.md §5.5).
// Uses the platform system font (San Francisco on iOS, Roboto on Android): no fontFamily is set
// and no custom fonts are loaded. Sizes scale with the user's font-size setting.

export const typography = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
