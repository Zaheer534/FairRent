import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, typography, type TypographyVariant } from '@/ui/theme';

export type AppTextVariant = TypographyVariant;

export type AppTextColor = 'primary' | 'secondary' | 'accent' | 'onAccent' | 'error' | 'success';

// `allowFontScaling` is deliberately excluded so callers cannot disable font scaling
// (docs/ARCHITECTURE.md §5.5). `maxFontSizeMultiplier` remains available from TextProps.
export type AppTextProps = Omit<TextProps, 'allowFontScaling'> & {
  /** Typography variant. Defaults to `body`. */
  variant?: AppTextVariant;
  /** Semantic text colour. Defaults to `primary`. */
  color?: AppTextColor;
};

const HEADER_VARIANTS: ReadonlySet<AppTextVariant> = new Set(['title', 'heading']);

export function AppText({
  variant = 'body',
  color = 'primary',
  style,
  accessibilityRole,
  role,
  ...textProps
}: AppTextProps) {
  // Titles and headings are announced as headers unless the caller supplies a role.
  const callerSetRole = accessibilityRole !== undefined || role !== undefined;
  const resolvedAccessibilityRole =
    !callerSetRole && HEADER_VARIANTS.has(variant) ? 'header' : accessibilityRole;

  return (
    <Text
      {...textProps}
      accessibilityRole={resolvedAccessibilityRole}
      role={role}
      style={[variantStyles[variant], colorStyles[color], style]}
    />
  );
}

const variantStyles = StyleSheet.create(typography);

const colorStyles = StyleSheet.create({
  primary: { color: colors.textPrimary },
  secondary: { color: colors.textSecondary },
  accent: { color: colors.accent },
  onAccent: { color: colors.textOnAccent },
  error: { color: colors.error },
  success: { color: colors.success },
}) satisfies Record<AppTextColor, unknown>;
