import { useEffect, useEffectEvent, useRef, useState, type Ref } from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  TextInput,
  View,
  type BlurEvent,
  type FocusEvent,
  type InputModeOptions,
  type KeyboardTypeOptions,
  type ReturnKeyTypeOptions,
  type TextInputInstance,
  type TextInputSubmitEditingEvent,
} from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { colors, radius, spacing, typography } from '@/ui/theme';

// Presentational and controlled: the parent owns `value` and validation. Form libraries such as
// React Hook Form are wired up in feature code, not here (docs/ARCHITECTURE.md §5.4).
// `style`, `allowFontScaling` and `maxFontSizeMultiplier` are deliberately not accepted, so callers
// cannot change the field's appearance or disable font scaling (docs/ARCHITECTURE.md §5.5).
export type AppTextInputProps = {
  /** Visible label; the start of the input's accessible name. */
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur?: (event: BlurEvent) => void;
  onFocus?: (event: FocusEvent) => void;
  onSubmitEditing?: (event: TextInputSubmitEditingEvent) => void;
  /** Supporting text shown below the field. */
  hint?: string;
  /** Inline field error. A non-empty string marks the field as invalid. */
  error?: string;
  /** Example text inside the empty field. Never a replacement for `label`. */
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  /** When both are set, React Native uses `inputMode` instead of `keyboardType`. */
  inputMode?: InputModeOptions;
  returnKeyType?: ReturnKeyTypeOptions;
  /** Defaults to `true`. When `false`, the field cannot be edited and looks disabled. */
  editable?: boolean;
  testID?: string;
  /** Reaches the native TextInput, for example to move focus to the field. */
  ref?: Ref<TextInputInstance>;
};

// Same minimum touch target as AppButton. A minimum, not a fixed height, so the text can grow
// with the user's font-size setting.
export const APP_TEXT_INPUT_MIN_HEIGHT = 48;

const BORDER_WIDTH = 1;
// Focus and error use a thicker border.
const EMPHASIS_BORDER_WIDTH = 2;
const PADDING_HORIZONTAL = spacing.md;
const PADDING_VERTICAL = spacing.sm;
// The padding shrinks by as much as the border grows, so the text does not move.
const BORDER_GROWTH = EMPHASIS_BORDER_WIDTH - BORDER_WIDTH;

// Screen readers get everything from the input itself, so the visible texts are hidden from them
// to avoid reading them twice:
// - accessible name (accessibilityLabel): the label, followed by the error when there is one.
//   The error is in the name, not the hint, because users can turn hints off (VoiceOver
//   "Speak Hints", TalkBack "Usage hints") and would then never hear it.
// - accessibilityHint: the optional hint only.
const HIDDEN_FROM_SCREEN_READERS = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;

// Ends each part with punctuation, so a screen reader pauses between them.
function toSentence(text: string): string {
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

export function AppTextInput({
  label,
  value,
  onChangeText,
  onBlur,
  onFocus,
  onSubmitEditing,
  hint,
  error,
  placeholder,
  keyboardType,
  inputMode,
  returnKeyType,
  editable = true,
  testID,
  ref,
}: AppTextInputProps) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);

  // For example "Total rent. Error: Enter an amount." Used as the accessible name and announced.
  const accessibleName = error ? `${toSentence(label)} ${toSentence(`Error: ${error}`)}` : label;

  // An effect event reads the current name without making a label change a reason to announce.
  const announceError = useEffectEvent(() => {
    // `queue` waits for earlier announcements on iOS; Android announces without options.
    AccessibilityInfo.announceForAccessibilityWithOptions(accessibleName, { queue: true });
  });

  // The error the field was mounted with, then the last one seen. Starting from the mount-time
  // error means an error already present at mount is not announced (including when Strict Mode
  // runs the effect twice); the user hears it in the accessible name on reaching the field.
  const previousErrorRef = useRef(error);

  // Runs after render. Announces when an error appears or its message changes after mount.
  // Re-renders with the same error, and clearing it, announce nothing.
  useEffect(() => {
    if (error && error !== previousErrorRef.current) {
      announceError();
    }
    previousErrorRef.current = error;
  }, [error]);

  const accessibilityHint = hint ? toSentence(hint) : undefined;

  const handleFocus = (event: FocusEvent) => {
    setFocused(true);
    onFocus?.(event);
  };

  const handleBlur = (event: BlurEvent) => {
    setFocused(false);
    onBlur?.(event);
  };

  return (
    <View style={styles.container}>
      <AppText variant="label" {...HIDDEN_FROM_SCREEN_READERS}>
        {label}
      </AppText>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onSubmitEditing={onSubmitEditing}
        placeholder={placeholder}
        keyboardType={keyboardType}
        inputMode={inputMode}
        returnKeyType={returnKeyType}
        editable={editable}
        testID={testID}
        accessibilityLabel={accessibleName}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: !editable }}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.accent}
        cursorColor={colors.accent}
        style={[
          styles.field,
          // Error takes priority over focus.
          hasError ? styles.error : focused && editable && styles.focused,
          !editable && styles.disabled,
        ]}
      />
      {hasError ? (
        <AppText variant="caption" color="error" {...HIDDEN_FROM_SCREEN_READERS}>
          {error}
        </AppText>
      ) : null}
      {hint ? (
        <AppText variant="caption" color="secondary" {...HIDDEN_FROM_SCREEN_READERS}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  field: {
    minHeight: APP_TEXT_INPUT_MIN_HEIGHT,
    paddingHorizontal: PADDING_HORIZONTAL,
    paddingVertical: PADDING_VERTICAL,
    borderWidth: BORDER_WIDTH,
    borderColor: colors.inputBorder,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    // No lineHeight: on iOS it misaligns and clips single-line TextInput text.
    fontSize: typography.body.fontSize,
    fontWeight: typography.body.fontWeight,
  },
  focused: {
    borderWidth: EMPHASIS_BORDER_WIDTH,
    borderColor: colors.accent,
    paddingHorizontal: PADDING_HORIZONTAL - BORDER_GROWTH,
    paddingVertical: PADDING_VERTICAL - BORDER_GROWTH,
  },
  error: {
    borderWidth: EMPHASIS_BORDER_WIDTH,
    borderColor: colors.error,
    paddingHorizontal: PADDING_HORIZONTAL - BORDER_GROWTH,
    paddingVertical: PADDING_VERTICAL - BORDER_GROWTH,
  },
  // Keeps the inputBorder outline (or the error border) so the field's edge stays visible.
  disabled: {
    backgroundColor: colors.disabledBackground,
    color: colors.disabledText,
  },
});
