import type { ViewStyle } from 'react-native';

import { palette } from './colors';

// Subtle elevation tokens (docs/ARCHITECTURE.md §5.5), using React Native's cross-platform
// `boxShadow` style. The design favours subtle borders, so shadows stay light.
// Shadow colour: palette.neutral900 with an #RRGGBBAA alpha suffix (14 ≈ 8%, 1A ≈ 10%).

export const elevation = {
  none: { boxShadow: [] },
  sm: {
    boxShadow: [{ offsetX: 0, offsetY: 1, blurRadius: 3, color: `${palette.neutral900}14` }],
  },
  md: {
    boxShadow: [{ offsetX: 0, offsetY: 2, blurRadius: 8, color: `${palette.neutral900}1A` }],
  },
} as const satisfies Record<string, ViewStyle>;

export type ElevationToken = keyof typeof elevation;
