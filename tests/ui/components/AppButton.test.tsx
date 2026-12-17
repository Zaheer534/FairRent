import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { Platform, processColor } from 'react-native';

import {
  APP_BUTTON_MIN_HEIGHT,
  AppButton,
  type AppButtonLayoutStyle,
} from '@/ui/components/AppButton';
import { colors, radius, spacing } from '@/ui/theme';

// A promise the test resolves or rejects by hand, to hold an async handler "in flight".
function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// A promise subclass returned by a test handler. Promises derived from it with then, catch or
// finally are instances of the same subclass, so the test can see every chain the button
// creates from the caller's promise, and whether anything subscribed to each of them.
class TrackedPromise<T> extends Promise<T> {
  static instances: TrackedPromise<unknown>[] = [];
  subscriptions = 0;

  constructor(
    executor: (
      resolve: (value: T | PromiseLike<T>) => void,
      reject: (reason?: unknown) => void,
    ) => void,
  ) {
    super(executor);
    TrackedPromise.instances.push(this);
  }

  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    this.subscriptions += 1;
    return super.then(onfulfilled, onrejected);
  }
}

// The handler a native press reaches, read through React Native's test-only Pressability hook
// (provided for test tools). Calling it directly lets a test run two presses inside one
// synchronous act scope, with no re-render between them.
function pressHandlerOf(element: { props: Record<string, unknown> }): (event: unknown) => void {
  const responder = element.props.onStartShouldSetResponder as
    { testOnly_pressabilityConfig?: () => { onPress?: (event: unknown) => void } } | undefined;
  const onPress = responder?.testOnly_pressabilityConfig?.().onPress;
  if (!onPress) {
    throw new Error('Expected a Pressable with an onPress handler');
  }
  return onPress;
}

const spinnerOf = (testID: string) =>
  screen.getByTestId(`${testID}-spinner`, { includeHiddenElements: true });

describe('AppButton', () => {
  afterEach(() => {
    // Undoes jest.replaceProperty(Platform, 'OS', ...) used by the Android tests.
    jest.restoreAllMocks();
  });

  describe('rendering', () => {
    it('renders the label and exposes the button role', async () => {
      await render(<AppButton label="Continue" onPress={jest.fn()} />);

      expect(screen.getByRole('button', { name: 'Continue' })).toBeOnTheScreen();
      expect(screen.getByText('Continue')).toBeOnTheScreen();
    });

    it('meets the 48-point minimum touch target without fixing the height', async () => {
      await render(<AppButton label="Continue" onPress={jest.fn()} />);

      const button = screen.getByRole('button', { name: 'Continue' });
      expect(APP_BUTTON_MIN_HEIGHT).toBe(48);
      expect(button).toHaveStyle({ minHeight: 48 });
      // A fixed height would stop the label growing with accessibility font sizes.
      expect(button).not.toHaveStyle({ height: 48 });
    });

    it('keeps font scaling enabled on the label', async () => {
      await render(<AppButton label="Continue" onPress={jest.fn()} />);

      const label = screen.getByText('Continue');
      expect(label.props.allowFontScaling).not.toBe(false);
      expect(label.props.maxFontSizeMultiplier).toBeUndefined();
    });

    it('passes accessibilityHint and testID through', async () => {
      await render(
        <AppButton
          label="Continue"
          onPress={jest.fn()}
          accessibilityHint="Enter the total rent first"
          testID="continue-button"
        />,
      );

      expect(screen.getByTestId('continue-button')).toHaveProp(
        'accessibilityHint',
        'Enter the total rent first',
      );
    });
  });

  describe('variants', () => {
    it('renders primary by default: accent background with readable label', async () => {
      await render(<AppButton label="Save" onPress={jest.fn()} />);

      expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({
        backgroundColor: colors.accent,
        borderColor: colors.accent,
      });
      expect(screen.getByText('Save')).toHaveStyle({ color: colors.textOnAccent });
    });

    it('renders secondary with a surface background and accent outline and label', async () => {
      await render(<AppButton label="Edit" variant="secondary" onPress={jest.fn()} />);

      expect(screen.getByRole('button', { name: 'Edit' })).toHaveStyle({
        backgroundColor: colors.surface,
        borderColor: colors.accent,
      });
      expect(screen.getByText('Edit')).toHaveStyle({ color: colors.accent });
    });
  });

  describe('caller layout style', () => {
    it('applies supported layout properties', async () => {
      await render(
        <AppButton
          label="Save"
          onPress={jest.fn()}
          style={{ marginTop: spacing.lg, width: 200, alignSelf: 'stretch', flex: 1 }}
        />,
      );

      expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({
        marginTop: spacing.lg,
        width: 200,
        alignSelf: 'stretch',
        flex: 1,
        backgroundColor: colors.accent,
      });
    });

    it('ignores essential properties that reach it through a wider style type', async () => {
      // Simulates a shared style object whose type slipped past the compile-time check.
      const smuggled = {
        marginTop: spacing.sm,
        height: 20,
        minHeight: 10,
        backgroundColor: '#FF0000',
        borderColor: '#FF0000',
        borderWidth: 4,
        opacity: 0.2,
        padding: 2,
        borderRadius: 0,
        overflow: 'visible',
      } as AppButtonLayoutStyle;
      await render(<AppButton label="Save" onPress={jest.fn()} style={smuggled} />);

      const button = screen.getByRole('button', { name: 'Save' });
      expect(button).toHaveStyle({
        marginTop: spacing.sm,
        minHeight: APP_BUTTON_MIN_HEIGHT,
        backgroundColor: colors.accent,
        borderColor: colors.accent,
        borderWidth: 1,
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        overflow: 'hidden',
      });
      expect(button).not.toHaveStyle({ height: 20 });
      expect(button).not.toHaveStyle({ opacity: 0.2 });
      expect(button).not.toHaveStyle({ padding: 2 });
    });

    it('rejects essential properties at compile time', () => {
      // Type-only check. Each entry must fail to type-check; if one ever compiles, its
      // directive becomes unused and `npm run typecheck` fails.
      const rejected: AppButtonLayoutStyle[] = [
        // @ts-expect-error minHeight belongs to the button (48-point touch target).
        { minHeight: 0 },
        // @ts-expect-error height would stop the label growing with font scaling.
        { height: 32 },
        // @ts-expect-error backgroundColor comes from the variant.
        { backgroundColor: '#FF0000' },
        // @ts-expect-error borderColor comes from the variant.
        { borderColor: '#FF0000' },
        // @ts-expect-error borderWidth belongs to the button.
        { borderWidth: 0 },
        // @ts-expect-error opacity would hide state and lower contrast.
        { opacity: 0.5 },
        // @ts-expect-error padding belongs to the button.
        { padding: 0 },
        // @ts-expect-error borderRadius belongs to the button.
        { borderRadius: 0 },
        // @ts-expect-error overflow keeps the Android ripple inside the corners.
        { overflow: 'visible' },
      ];
      const renderWithHeight = () => (
        // @ts-expect-error the style prop rejects non-layout properties in JSX too.
        <AppButton label="Save" onPress={jest.fn()} style={{ height: 32 }} />
      );

      expect(rejected).toHaveLength(9);
      expect(typeof renderWithHeight).toBe('function');
    });
  });

  describe('pressed feedback', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    // Starts a long press and pauses part-way, while the button is still pressed.
    // The no-op advanceTimers stops user-event fast-forwarding the fake timers itself.
    async function holdPress(name: string) {
      const user = userEvent.setup({ advanceTimers: async () => {} });
      const pressing = user.longPress(screen.getByRole('button', { name }), { duration: 1000 });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(100);
      });
      const release = async () => {
        await act(async () => {
          await jest.advanceTimersByTimeAsync(2000);
        });
        await pressing;
      };
      return release;
    }

    it('darkens the primary variant to accentPressed while pressed on iOS', async () => {
      await render(<AppButton label="Save" onPress={jest.fn()} />);

      const release = await holdPress('Save');
      expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({
        backgroundColor: colors.accentPressed,
      });

      await release();
      expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({
        backgroundColor: colors.accent,
      });
    });

    it('darkens the secondary outline and label to accentPressed while pressed on iOS', async () => {
      await render(<AppButton label="Edit" variant="secondary" onPress={jest.fn()} />);

      const release = await holdPress('Edit');
      const button = screen.getByRole('button', { name: 'Edit' });
      expect(button).toHaveStyle({
        backgroundColor: colors.surface,
        borderColor: colors.accentPressed,
      });
      expect(screen.getByText('Edit')).toHaveStyle({ color: colors.accentPressed });
      // No opacity treatment: it would lower the label's contrast.
      expect(button).not.toHaveStyle({ opacity: 0.7 });

      await release();
      expect(button).toHaveStyle({ borderColor: colors.accent });
      expect(screen.getByText('Edit')).toHaveStyle({ color: colors.accent });
    });

    it('shows no pressed feedback while loading', async () => {
      await render(<AppButton label="Save" onPress={jest.fn()} loading />);

      const release = await holdPress('Save');
      expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({
        backgroundColor: colors.accent,
      });
      await release();
    });

    // Pressing is not simulated on Android: the ripple calls a native view command
    // that does not exist in Jest. These tests check the ripple configuration only.
    it('attaches an accentPressed native ripple to the primary variant on Android', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      await render(<AppButton label="Save" onPress={jest.fn()} />);

      expect(screen.getByRole('button', { name: 'Save' }).props.nativeBackgroundAndroid).toEqual(
        expect.objectContaining({
          type: 'RippleAndroid',
          color: processColor(colors.accentPressed),
        }),
      );
    });

    it('attaches the platform default ripple to the secondary variant on Android', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      await render(<AppButton label="Edit" variant="secondary" onPress={jest.fn()} />);

      const ripple = screen.getByRole('button', { name: 'Edit' }).props.nativeBackgroundAndroid;
      expect(ripple).toEqual(expect.objectContaining({ type: 'RippleAndroid' }));
      expect(ripple.color).toBeUndefined();
    });

    it('does not attach the Android ripple while loading', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      await render(<AppButton label="Save" onPress={jest.fn()} loading />);

      expect(
        screen.getByRole('button', { name: 'Save' }).props.nativeBackgroundAndroid,
      ).toBeUndefined();
    });
  });

  describe('disabled', () => {
    it('ignores presses and exposes the disabled state', async () => {
      const onPress = jest.fn();
      const user = userEvent.setup();
      await render(<AppButton label="Continue" onPress={onPress} disabled />);

      const button = screen.getByRole('button', { name: 'Continue' });
      await user.press(button);

      expect(onPress).not.toHaveBeenCalled();
      expect(button).toBeDisabled();
      expect(button).not.toBeBusy();
    });

    it('uses the disabled background and text tokens', async () => {
      await render(<AppButton label="Continue" variant="secondary" onPress={jest.fn()} disabled />);

      expect(screen.getByRole('button', { name: 'Continue' })).toHaveStyle({
        backgroundColor: colors.disabledBackground,
      });
      expect(screen.getByText('Continue')).toHaveStyle({ color: colors.disabledText });
    });

    it('does not attach the Android ripple while disabled', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      await render(<AppButton label="Continue" onPress={jest.fn()} disabled />);

      expect(
        screen.getByRole('button', { name: 'Continue' }).props.nativeBackgroundAndroid,
      ).toBeUndefined();
    });
  });

  describe('loading', () => {
    it('ignores presses, shows a spinner, keeps the label and exposes busy and disabled', async () => {
      const onPress = jest.fn();
      const user = userEvent.setup();
      await render(<AppButton label="Save" onPress={onPress} loading testID="save" />);

      const button = screen.getByRole('button', { name: 'Save' });
      await user.press(button);

      expect(onPress).not.toHaveBeenCalled();
      expect(button).toBeBusy();
      expect(button).toBeDisabled();
      expect(screen.getByText('Save')).toBeOnTheScreen();
      // The spinner is hidden from screen readers; the button announces "busy" instead.
      expect(spinnerOf('save')).toBeTruthy();
      expect(screen.queryByTestId('save-spinner')).toBeNull();
    });

    it('keeps the primary colours while loading, with a spinner matching the label', async () => {
      await render(<AppButton label="Save" onPress={jest.fn()} loading testID="save" />);

      expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({
        backgroundColor: colors.accent,
        borderColor: colors.accent,
      });
      expect(screen.getByText('Save')).toHaveStyle({ color: colors.textOnAccent });
      expect(spinnerOf('save')).toHaveProp('color', colors.textOnAccent);
    });

    it('keeps the secondary colours while loading, with a spinner matching the label', async () => {
      await render(
        <AppButton label="Edit" variant="secondary" onPress={jest.fn()} loading testID="edit" />,
      );

      expect(screen.getByRole('button', { name: 'Edit' })).toHaveStyle({
        backgroundColor: colors.surface,
        borderColor: colors.accent,
      });
      expect(screen.getByText('Edit')).toHaveStyle({ color: colors.accent });
      expect(spinnerOf('edit')).toHaveProp('color', colors.accent);
    });

    it('uses the disabled appearance when both disabled and loading', async () => {
      await render(<AppButton label="Save" onPress={jest.fn()} loading disabled testID="save" />);

      expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({
        backgroundColor: colors.disabledBackground,
      });
      expect(screen.getByText('Save')).toHaveStyle({ color: colors.disabledText });
      expect(spinnerOf('save')).toHaveProp('color', colors.disabledText);
    });

    it('does not show a spinner or busy state when idle', async () => {
      await render(<AppButton label="Save" onPress={jest.fn()} testID="save" />);

      expect(screen.getByRole('button', { name: 'Save' })).not.toBeBusy();
      expect(screen.queryByTestId('save-spinner', { includeHiddenElements: true })).toBeNull();
    });
  });

  describe('press handling and duplicate-tap protection', () => {
    beforeEach(() => {
      TrackedPromise.instances = [];
    });

    it('calls a synchronous handler on every press and stays idle', async () => {
      const onPress = jest.fn();
      const user = userEvent.setup();
      await render(<AppButton label="Add room" onPress={onPress} />);

      const button = screen.getByRole('button', { name: 'Add room' });
      await user.press(button);
      await user.press(button);

      expect(onPress).toHaveBeenCalledTimes(2);
      expect(button).not.toBeBusy();
    });

    it('lets a synchronous handler error propagate without locking the button', async () => {
      const failure = new Error('Invalid input');
      const onPress = jest
        .fn()
        .mockImplementationOnce(() => {
          throw failure;
        })
        .mockReturnValue(undefined);
      await render(<AppButton label="Save" onPress={onPress} />);

      const button = screen.getByRole('button', { name: 'Save' });
      await expect(fireEvent.press(button)).rejects.toBe(failure);
      expect(button).not.toBeBusy();
      await fireEvent.press(button);

      expect(onPress).toHaveBeenCalledTimes(2);
    });

    it('ignores a press the handler triggers before returning its promise', async () => {
      const pending = deferred();
      let press!: (event: unknown) => void;
      let triggeredNestedPress = false;
      const onPress = jest.fn(() => {
        // Re-entrant press, before the handler has returned its promise.
        if (!triggeredNestedPress) {
          triggeredNestedPress = true;
          press({ nativeEvent: {} });
        }
        return pending.promise;
      });
      await render(<AppButton label="Save" onPress={onPress} />);

      press = pressHandlerOf(screen.getByRole('button', { name: 'Save' }));
      await act(() => {
        press({ nativeEvent: {} });
      });

      expect(triggeredNestedPress).toBe(true);
      expect(onPress).toHaveBeenCalledTimes(1);

      await act(async () => {
        pending.resolve();
      });
    });

    it('calls an async handler once for two presses in the same frame', async () => {
      const pending = deferred();
      const onPress = jest.fn(() => pending.promise);
      await render(<AppButton label="Save" onPress={onPress} />);

      const press = pressHandlerOf(screen.getByRole('button', { name: 'Save' }));
      // Both presses run synchronously inside one act scope, so React does not re-render
      // between them: only a lock that does not wait for a re-render blocks the second.
      await act(() => {
        press({ nativeEvent: {} });
        press({ nativeEvent: {} });
      });

      expect(onPress).toHaveBeenCalledTimes(1);

      await act(async () => {
        pending.resolve();
      });
    });

    it('shows busy feedback while an async handler is pending, then returns to idle', async () => {
      const pending = deferred();
      const onPress = jest.fn(() => pending.promise);
      const user = userEvent.setup();
      await render(<AppButton label="Save" onPress={onPress} testID="save" />);

      const button = screen.getByRole('button', { name: 'Save' });
      await user.press(button);

      // Pending: busy and disabled for screen readers, spinner shown, variant colours kept.
      expect(button).toBeBusy();
      expect(button).toBeDisabled();
      expect(button).toHaveStyle({ backgroundColor: colors.accent });
      expect(screen.getByText('Save')).toHaveStyle({ color: colors.textOnAccent });
      expect(spinnerOf('save')).toHaveProp('color', colors.textOnAccent);

      // Further presses are ignored while pending.
      await user.press(button);
      expect(onPress).toHaveBeenCalledTimes(1);

      await act(async () => {
        pending.resolve();
      });

      expect(button).not.toBeBusy();
      expect(button).not.toBeDisabled();
      expect(screen.queryByTestId('save-spinner', { includeHiddenElements: true })).toBeNull();
    });

    it('releases the lock after the promise fulfils', async () => {
      const first = deferred();
      const onPress = jest.fn().mockReturnValueOnce(first.promise).mockReturnValue(undefined);
      const user = userEvent.setup();
      await render(<AppButton label="Save" onPress={onPress} />);

      const button = screen.getByRole('button', { name: 'Save' });
      await user.press(button);
      await act(async () => {
        first.resolve();
      });
      await user.press(button);

      expect(onPress).toHaveBeenCalledTimes(2);
    });

    it('releases the lock after the promise rejects and leaves the rejection unhandled', async () => {
      const failure = new Error('Save failed');
      let rejectSave!: (reason: unknown) => void;
      const save = new TrackedPromise<void>((_resolve, reject) => {
        rejectSave = reject;
      });
      const onPress = jest.fn().mockReturnValueOnce(save).mockReturnValue(undefined);
      const user = userEvent.setup();
      await render(<AppButton label="Save" onPress={onPress} />);

      const button = screen.getByRole('button', { name: 'Save' });
      await user.press(button);
      expect(button).toBeBusy();

      // Chains the button derived from the caller's promise that nothing handles.
      const unhandledChains = TrackedPromise.instances.filter(
        (promise) => promise !== save && promise.subscriptions === 0,
      );
      // The test observes them, so the intentional unhandled rejection does not fail Jest.
      const outcomes = Promise.allSettled(unhandledChains);

      await act(async () => {
        rejectSave(failure);
      });

      // Not swallowed: an unhandled chain rejects with the caller's own error.
      expect(await outcomes).toContainEqual({ status: 'rejected', reason: failure });
      // Lock released: the button is idle again and accepts the next press.
      expect(button).not.toBeBusy();
      await user.press(button);
      expect(onPress).toHaveBeenCalledTimes(2);
    });
  });
});
