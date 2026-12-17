import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, spacing } from '@/ui/theme';

// Screen layout wrapper: safe areas, keyboard avoidance and the screen's content area
// (docs/ARCHITECTURE.md §5.4). It knows nothing about navigation: screens under the native Stack
// header pass the header height as `keyboardVerticalOffset`.
export type AppScreenProps = {
  children: ReactNode;
  /** Defaults to `true`: the content scrolls. `false` renders a fixed View. */
  scrollable?: boolean;
  /**
   * Safe-area edges to respect. Defaults to all four. Insets are applied only where the screen
   * actually meets a system area, so a screen below the native header gets no extra top padding.
   */
  edges?: readonly Edge[];
  /** Height of anything above the screen that the keyboard calculation must allow for, such as
   * the native header. Defaults to 0. */
  keyboardVerticalOffset?: number;
  testID?: string;
};

const ALL_EDGES: readonly Edge[] = ['top', 'right', 'bottom', 'left'];

export function AppScreen({
  children,
  scrollable = true,
  edges = ALL_EDGES,
  keyboardVerticalOffset = 0,
  testID,
}: AppScreenProps) {
  return (
    <SafeAreaView edges={edges} style={styles.screen} testID={testID}>
      {/* Pads the bottom by however much the keyboard overlaps the screen, on both platforms. */}
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={keyboardVerticalOffset}
        style={styles.fill}
        testID={testID ? `${testID}-keyboard` : undefined}
      >
        {scrollable ? (
          <ScrollView
            // Taps on buttons and inputs work while the keyboard is open.
            keyboardShouldPersistTaps="handled"
            style={styles.fill}
            contentContainerStyle={styles.content}
            testID={testID ? `${testID}-content` : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[styles.fill, styles.content]}
            testID={testID ? `${testID}-content` : undefined}
          >
            {children}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  fill: {
    flex: 1,
  },
  // Grows to fill the screen, so short content can still use the full height.
  content: {
    flexGrow: 1,
    padding: spacing.lg,
  },
});
