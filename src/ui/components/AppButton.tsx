import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type PressableAndroidRippleConfig,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText, type AppTextColor } from '@/ui/components/AppText';
import { colors, radius, spacing } from '@/ui/theme';

export type AppButtonVariant = 'primary' | 'secondary';

// Layout properties a caller may set. Colours, sizing, padding, borders, opacity and overflow
// belong to the button, so the 48-point touch target and the variant appearance stay intact.
const LAYOUT_STYLE_KEYS = [
  'margin',
  'marginHorizontal',
  'marginVertical',
  'marginTop',
  'marginBottom',
  'marginLeft',
  'marginRight',
  'marginStart',
  'marginEnd',
  'width',
  'minWidth',
  'maxWidth',
  'alignSelf',
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
] as const satisfies readonly (keyof ViewStyle)[];

export type AppButtonLayoutStyle = Pick<ViewStyle, (typeof LAYOUT_STYLE_KEYS)[number]>;

export type AppButtonProps = {
  /** Visible label; also the accessible name. */
  label: string;
  /**
   * Press handler. If it returns a promise, the button shows its busy state and ignores
   * further presses until the promise settles, whether it fulfils or rejects.
   *
   * Handle expected errors inside the handler (for example with try/catch). React Native's
   * press events ignore return values, so a rejection cannot reach the caller through the
   * button. If the promise rejects, the button releases its lock and leaves the rejection
   * unhandled; it surfaces as an unhandled promise rejection rather than being swallowed.
   */
  onPress: (event: GestureResponderEvent) => void | Promise<unknown>;
  /** Defaults to `primary`. */
  variant?: AppButtonVariant;
  disabled?: boolean;
  /** Shows a spinner next to the label, blocks presses, and reports the busy state. */
  loading?: boolean;
  /** Extra context for screen readers, for example why the button is disabled. */
  accessibilityHint?: string;
  testID?: string;
  /** Layout only. Any other style property is ignored. */
  style?: StyleProp<AppButtonLayoutStyle>;
};

// Minimum touch target that satisfies both iOS (44 pt) and Android (48 dp) guidance.
// A minimum, not a fixed height, so the label can grow with the user's font-size setting.
export const APP_BUTTON_MIN_HEIGHT = 48;

const RIPPLE: Record<AppButtonVariant, PressableAndroidRippleConfig> = {
  primary: { color: colors.accentPressed },
  // No colour: Android uses the platform's default ripple, which keeps the accent label readable.
  // React Native only enables the ripple when color, borderless or radius is set, hence borderless.
  secondary: { borderless: false },
};

const LABEL_COLOR: Record<AppButtonVariant, AppTextColor> = {
  primary: 'onAccent',
  secondary: 'accent',
};

// The spinner matches the label colour, so it has the same contrast as the label.
const SPINNER_COLOR: Record<AppButtonVariant, string> = {
  primary: colors.textOnAccent,
  secondary: colors.accent,
};

// Keeps only the supported layout properties. The type already rejects other properties in
// object literals; this also covers styles whose wider type slipped through (for example a
// shared style object), so essential button properties cannot be overridden at runtime.
function pickLayoutStyle(style: StyleProp<AppButtonLayoutStyle>): AppButtonLayoutStyle {
  const flattened: AppButtonLayoutStyle = StyleSheet.flatten(style) ?? {};
  return Object.fromEntries(
    LAYOUT_STYLE_KEYS.filter((key) => flattened[key] !== undefined).map((key) => [
      key,
      flattened[key],
    ]),
  );
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  accessibilityHint,
  testID,
  style,
}: AppButtonProps) {
  // The ref blocks a second press in the same frame, before React re-renders.
  // The state drives the visible busy feedback while an async onPress is pending.
  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);

  const busy = loading || pending;
  const inactive = disabled || busy;

  const handlePress = (event: GestureResponderEvent) => {
    if (inactive || pendingRef.current) {
      return;
    }
    // Lock before calling the handler, so a press it triggers synchronously is ignored.
    pendingRef.current = true;
    let result: void | Promise<unknown>;
    try {
      result = onPress(event);
    } catch (error) {
      pendingRef.current = false;
      throw error;
    }
    if (result instanceof Promise) {
      setPending(true);
      // One chain: `finally` runs on fulfilment and rejection. The promise it returns keeps a
      // rejection and is deliberately left unhandled, so the error is not swallowed.
      void result.finally(() => {
        pendingRef.current = false;
        setPending(false);
      });
    } else {
      pendingRef.current = false;
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ busy }}
      disabled={inactive}
      android_ripple={inactive ? undefined : RIPPLE[variant]}
      onPress={handlePress}
      testID={testID}
      style={({ pressed }) => [
        pickLayoutStyle(style),
        styles.base,
        disabled ? styles.disabled : variantStyles[variant],
        pressed && !inactive && Platform.OS === 'ios' && pressedStyles[variant],
      ]}
    >
      {({ pressed }) => (
        <View style={styles.content}>
          {busy ? (
            <ActivityIndicator
              size="small"
              color={disabled ? colors.disabledText : SPINNER_COLOR[variant]}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              testID={testID ? `${testID}-spinner` : 'app-button-spinner'}
            />
          ) : null}
          <AppText
            variant="label"
            color={LABEL_COLOR[variant]}
            style={[
              styles.label,
              disabled && styles.labelDisabled,
              pressed && !inactive && Platform.OS === 'ios' && pressedLabelStyles[variant],
            ]}
          >
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: APP_BUTTON_MIN_HEIGHT,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    // Keeps the Android ripple inside the rounded corners.
    overflow: 'hidden',
  },
  disabled: {
    backgroundColor: colors.disabledBackground,
    borderColor: colors.disabledBackground,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  label: {
    textAlign: 'center',
    flexShrink: 1,
  },
  // AppText has no disabled colour, so the disabled token is applied here.
  labelDisabled: {
    color: colors.disabledText,
  },
});

const variantStyles = StyleSheet.create({
  primary: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderColor: colors.accent,
  },
}) satisfies Record<AppButtonVariant, unknown>;

// iOS pressed feedback. Android uses the native ripple instead.
const pressedStyles = StyleSheet.create({
  primary: {
    backgroundColor: colors.accentPressed,
    borderColor: colors.accentPressed,
  },
  secondary: {
    borderColor: colors.accentPressed,
  },
}) satisfies Record<AppButtonVariant, unknown>;

// The secondary label darkens with its outline. accentPressed on surface keeps the label above
// the 4.5:1 normal-text contrast target (no opacity, which would lower it).
const pressedLabelStyles = StyleSheet.create({
  primary: {},
  secondary: {
    color: colors.accentPressed,
  },
}) satisfies Record<AppButtonVariant, unknown>;
