// Corner radius tokens (docs/ARCHITECTURE.md §5.5).

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  full: 999,
} as const;

export type RadiusToken = keyof typeof radius;
