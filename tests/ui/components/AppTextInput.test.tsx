import { createRef, StrictMode } from 'react';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet, type TextInputInstance } from 'react-native';

import {
  APP_TEXT_INPUT_MIN_HEIGHT,
  AppTextInput,
  type AppTextInputProps,
} from '@/ui/components/AppTextInput';
import { colors } from '@/ui/theme';

const LABEL = 'Total rent';

// Renders a field with the required props; each test overrides what it needs.
function renderInput(props: Partial<AppTextInputProps> = {}) {
  return render(<AppTextInput label={LABEL} value="" onChangeText={jest.fn()} {...props} />);
}

// The native input, found by its accessible name. The name starts with the visible label and
// continues with the error when there is one, hence the partial match.
const getInput = () => screen.getByLabelText(LABEL, { exact: false });

// Visible texts are hidden from screen readers, so finding them needs includeHiddenElements.
const getVisibleText = (text: string) => screen.getByText(text, { includeHiddenElements: true });

const focusEvent = { nativeEvent: {} };

describe('AppTextInput', () => {
  let announce: jest.SpiedFunction<typeof AccessibilityInfo.announceForAccessibilityWithOptions>;

  beforeEach(() => {
    // Native screen-reader announcements cannot run in Jest; record them instead.
    announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => {});
    announce.mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('rendering', () => {
    it('shows the visible label and uses it as the accessible name', async () => {
      await renderInput();

      expect(getVisibleText(LABEL)).toBeOnTheScreen();
      expect(getInput()).toHaveProp('accessibilityLabel', LABEL);
    });

    it('keeps the label when a placeholder is set', async () => {
      await renderInput({ placeholder: 'e.g. 1200' });

      const input = screen.getByPlaceholderText('e.g. 1200');
      expect(input).toHaveProp('accessibilityLabel', LABEL);
      expect(getVisibleText(LABEL)).toBeOnTheScreen();
      expect(input.props.placeholderTextColor).toBe(colors.textSecondary);
    });

    it('shows the hint when one is supplied', async () => {
      await renderInput({ hint: 'The monthly total for the whole property' });

      expect(getVisibleText('The monthly total for the whole property')).toBeOnTheScreen();
    });

    it('shows no hint when none is supplied', async () => {
      await renderInput();

      // Only the label is rendered as text.
      expect(screen.getAllByText(/.+/, { includeHiddenElements: true })).toHaveLength(1);
      expect(getInput().props.accessibilityHint).toBeUndefined();
    });

    it('shows the error visibly when one is supplied', async () => {
      await renderInput({ error: 'Enter an amount' });

      expect(getVisibleText('Enter an amount')).toBeOnTheScreen();
      expect(getVisibleText('Enter an amount')).toHaveStyle({ color: colors.error });
    });

    it('treats an empty error string as no error', async () => {
      await renderInput({ error: '' });

      expect(getInput()).toHaveStyle({ borderColor: colors.inputBorder, borderWidth: 1 });
      expect(getInput()).toHaveProp('accessibilityLabel', LABEL);
      expect(getInput().props.accessibilityHint).toBeUndefined();
      expect(announce).not.toHaveBeenCalled();
    });

    it('meets the 48-point minimum height without fixing the height', async () => {
      await renderInput();

      expect(APP_TEXT_INPUT_MIN_HEIGHT).toBe(48);
      expect(getInput()).toHaveStyle({ minHeight: 48 });
      expect(StyleSheet.flatten(getInput().props.style).height).toBeUndefined();
    });

    it('keeps font scaling enabled on the input and its texts', async () => {
      await renderInput({ hint: 'Monthly total', error: 'Enter an amount' });

      for (const element of [
        getInput(),
        getVisibleText(LABEL),
        getVisibleText('Monthly total'),
        getVisibleText('Enter an amount'),
      ]) {
        expect(element.props.allowFontScaling).not.toBe(false);
        expect(element.props.maxFontSizeMultiplier).toBeUndefined();
      }
    });
  });

  describe('controlled value', () => {
    it('shows the value it is given', async () => {
      await renderInput({ value: '1200' });

      expect(getInput()).toHaveDisplayValue('1200');
    });

    it('reports entered text and shows it only once the parent supplies it', async () => {
      const onChangeText = jest.fn();
      const { rerender } = await renderInput({ onChangeText });

      await fireEvent.changeText(getInput(), '1200');

      expect(onChangeText).toHaveBeenCalledWith('1200');
      // The parent has not passed the new value yet, so the field still shows the old one.
      expect(getInput()).toHaveDisplayValue('');

      await rerender(<AppTextInput label={LABEL} value="1200" onChangeText={onChangeText} />);
      expect(getInput()).toHaveDisplayValue('1200');
    });
  });

  describe('native props and ref', () => {
    it('passes focus, blur and submit events to the caller', async () => {
      const onFocus = jest.fn();
      const onBlur = jest.fn();
      const onSubmitEditing = jest.fn();
      await renderInput({ onFocus, onBlur, onSubmitEditing });

      await fireEvent(getInput(), 'focus', focusEvent);
      await fireEvent(getInput(), 'submitEditing', { nativeEvent: { text: '1200' } });
      await fireEvent(getInput(), 'blur', focusEvent);

      expect(onFocus).toHaveBeenCalledWith(focusEvent);
      expect(onSubmitEditing).toHaveBeenCalledWith({ nativeEvent: { text: '1200' } });
      expect(onBlur).toHaveBeenCalledWith(focusEvent);
    });

    it('passes keyboard props to the native input', async () => {
      // Both are passed through; React Native's TextInput uses inputMode over keyboardType.
      await renderInput({
        keyboardType: 'number-pad',
        inputMode: 'decimal',
        returnKeyType: 'next',
      });

      const input = getInput();
      expect(input).toHaveProp('keyboardType', 'number-pad');
      expect(input).toHaveProp('inputMode', 'decimal');
      expect(input).toHaveProp('returnKeyType', 'next');
    });

    it('passes testID through', async () => {
      await renderInput({ testID: 'total-rent' });

      expect(screen.getByTestId('total-rent')).toBe(getInput());
    });

    it('gives the ref the native input instance', async () => {
      const ref = createRef<TextInputInstance>();
      await renderInput({ ref });

      expect(ref.current).not.toBeNull();
      expect(typeof ref.current?.focus).toBe('function');
      expect(typeof ref.current?.blur).toBe('function');
      expect(typeof ref.current?.clear).toBe('function');
      expect(typeof ref.current?.isFocused).toBe('function');
    });
  });

  describe('visual states', () => {
    it('uses a 1-point inputBorder outline on a surface background by default', async () => {
      await renderInput({ value: '1200' });

      expect(getInput()).toHaveStyle({
        borderColor: colors.inputBorder,
        borderWidth: 1,
        backgroundColor: colors.surface,
        color: colors.textPrimary,
      });
      expect(getInput().props.selectionColor).toBe(colors.accent);
      expect(getInput().props.cursorColor).toBe(colors.accent);
    });

    it('switches to a 2-point accent outline while focused and back on blur', async () => {
      await renderInput();

      await fireEvent(getInput(), 'focus', focusEvent);
      expect(getInput()).toHaveStyle({ borderColor: colors.accent, borderWidth: 2 });

      await fireEvent(getInput(), 'blur', focusEvent);
      expect(getInput()).toHaveStyle({ borderColor: colors.inputBorder, borderWidth: 1 });
    });

    it('reduces the padding as the border grows, so the text does not move', async () => {
      await renderInput();
      const inset = () => {
        const style = StyleSheet.flatten(getInput().props.style);
        return {
          horizontal: Number(style.borderWidth) + Number(style.paddingHorizontal),
          vertical: Number(style.borderWidth) + Number(style.paddingVertical),
        };
      };

      const idle = inset();
      await fireEvent(getInput(), 'focus', focusEvent);

      expect(inset()).toEqual(idle);
    });

    it('reduces the padding for the error outline too', async () => {
      const { rerender } = await renderInput();
      const inset = () => {
        const style = StyleSheet.flatten(getInput().props.style);
        return {
          horizontal: Number(style.borderWidth) + Number(style.paddingHorizontal),
          vertical: Number(style.borderWidth) + Number(style.paddingVertical),
        };
      };

      const idle = inset();
      await rerender(
        <AppTextInput label={LABEL} value="" onChangeText={jest.fn()} error="Enter an amount" />,
      );

      expect(getInput()).toHaveStyle({ borderWidth: 2 });
      expect(inset()).toEqual(idle);
    });

    it('uses a 2-point error outline when there is an error', async () => {
      await renderInput({ error: 'Enter an amount' });

      expect(getInput()).toHaveStyle({ borderColor: colors.error, borderWidth: 2 });
    });

    it('keeps the error outline while focused', async () => {
      await renderInput({ error: 'Enter an amount' });

      await fireEvent(getInput(), 'focus', focusEvent);

      expect(getInput()).toHaveStyle({ borderColor: colors.error, borderWidth: 2 });
    });
  });

  describe('disabled (editable={false})', () => {
    it('does not accept edits and reports the disabled state', async () => {
      const onChangeText = jest.fn();
      const user = userEvent.setup();
      await renderInput({ editable: false, value: '1200', onChangeText });

      await user.type(getInput(), '5');

      expect(onChangeText).not.toHaveBeenCalled();
      expect(getInput()).toHaveProp('editable', false);
      expect(getInput()).toHaveProp('accessibilityState', { disabled: true });
      expect(getInput()).toBeDisabled();
    });

    it('uses the disabled background and text colours', async () => {
      await renderInput({ editable: false, value: '1200' });

      expect(getInput()).toHaveStyle({
        backgroundColor: colors.disabledBackground,
        color: colors.disabledText,
      });
    });

    it('keeps the label, hint and error', async () => {
      await renderInput({ editable: false, hint: 'Monthly total', error: 'Enter an amount' });

      expect(getVisibleText(LABEL)).toBeOnTheScreen();
      expect(getVisibleText('Monthly total')).toBeOnTheScreen();
      expect(getVisibleText('Enter an amount')).toBeOnTheScreen();
      expect(getInput()).toHaveProp('accessibilityLabel', 'Total rent. Error: Enter an amount.');
      expect(getInput()).toHaveProp('accessibilityHint', 'Monthly total.');
    });

    it('shows no focus outline if a disabled field receives focus', async () => {
      await renderInput({ editable: false });

      await fireEvent(getInput(), 'focus', focusEvent);

      expect(getInput()).toHaveStyle({ borderColor: colors.inputBorder, borderWidth: 1 });
    });

    it('keeps the error outline on the disabled background', async () => {
      await renderInput({ editable: false, error: 'Enter an amount' });

      expect(getInput()).toHaveStyle({
        borderColor: colors.error,
        borderWidth: 2,
        backgroundColor: colors.disabledBackground,
        color: colors.disabledText,
      });
    });

    it('is editable and not disabled by default', async () => {
      await renderInput();

      expect(getInput()).toHaveProp('editable', true);
      expect(getInput()).toHaveProp('accessibilityState', { disabled: false });
      expect(getInput()).not.toBeDisabled();
    });
  });

  describe('screen-reader behaviour', () => {
    it('adds the error to the accessible name and keeps the hint separate', async () => {
      await renderInput({ hint: 'Monthly total', error: 'Enter an amount' });

      expect(getInput()).toHaveProp('accessibilityLabel', 'Total rent. Error: Enter an amount.');
      expect(getInput()).toHaveProp('accessibilityHint', 'Monthly total.');
    });

    it('does not repeat the error in the hint, keeping existing punctuation', async () => {
      await renderInput({ error: 'Enter an amount.' });

      expect(getInput()).toHaveProp('accessibilityLabel', 'Total rent. Error: Enter an amount.');
      expect(getInput().props.accessibilityHint).toBeUndefined();
    });

    it('uses the hint alone when there is no error, keeping existing punctuation', async () => {
      await renderInput({ hint: 'Include all bills?' });

      expect(getInput()).toHaveProp('accessibilityLabel', LABEL);
      expect(getInput()).toHaveProp('accessibilityHint', 'Include all bills?');
    });

    it('returns the accessible name to the label when the error clears', async () => {
      const { rerender } = await renderInput({ error: 'Enter an amount' });

      await rerender(<AppTextInput label={LABEL} value="" onChangeText={jest.fn()} />);

      expect(getInput()).toHaveProp('accessibilityLabel', LABEL);
    });

    it('hides the visible label, hint and error so they are not read twice', async () => {
      await renderInput({ hint: 'Monthly total', error: 'Enter an amount' });

      // Present on screen, but not in the accessibility tree.
      for (const text of [LABEL, 'Monthly total', 'Enter an amount']) {
        expect(getVisibleText(text)).toBeOnTheScreen();
        expect(screen.queryByText(text)).toBeNull();
      }
    });

    it('keeps the input itself accessible', async () => {
      await renderInput();

      // getByLabelText excludes elements hidden from screen readers by default.
      const input = getInput();
      expect(input.props.accessibilityElementsHidden).toBeUndefined();
      expect(input.props.importantForAccessibility).toBeUndefined();
    });
  });

  describe('error announcements', () => {
    const props = { label: LABEL, value: '', onChangeText: jest.fn() };

    it('announces nothing at mount when there is no error', async () => {
      await render(<AppTextInput {...props} />);

      expect(announce).not.toHaveBeenCalled();
    });

    it('does not announce an error that is already present at mount', async () => {
      await render(<AppTextInput {...props} error="Enter an amount" />);

      expect(announce).not.toHaveBeenCalled();
    });

    it('does not announce a mount-time error in Strict Mode, where effects run twice', async () => {
      await render(
        <StrictMode>
          <AppTextInput {...props} error="Enter an amount" />
        </StrictMode>,
      );

      expect(announce).not.toHaveBeenCalled();
    });

    it('announces once, queued, when an error appears after mount', async () => {
      const { rerender } = await render(<AppTextInput {...props} />);

      await rerender(<AppTextInput {...props} error="Enter an amount" />);

      expect(announce).toHaveBeenCalledTimes(1);
      expect(announce).toHaveBeenCalledWith('Total rent. Error: Enter an amount.', {
        queue: true,
      });
    });

    it('announces once in Strict Mode when an error appears after mount', async () => {
      const { rerender } = await render(
        <StrictMode>
          <AppTextInput {...props} />
        </StrictMode>,
      );

      await rerender(
        <StrictMode>
          <AppTextInput {...props} error="Enter an amount" />
        </StrictMode>,
      );

      expect(announce).toHaveBeenCalledTimes(1);
    });

    it('announces when a mount-time error changes', async () => {
      const { rerender } = await render(<AppTextInput {...props} error="Enter an amount" />);

      await rerender(<AppTextInput {...props} error="Enter a positive amount" />);

      expect(announce).toHaveBeenCalledTimes(1);
      expect(announce).toHaveBeenCalledWith('Total rent. Error: Enter a positive amount.', {
        queue: true,
      });
    });

    it('announces again when the error message changes', async () => {
      const { rerender } = await render(<AppTextInput {...props} />);

      await rerender(<AppTextInput {...props} error="Enter an amount" />);
      await rerender(<AppTextInput {...props} error="Enter a positive amount" />);

      expect(announce).toHaveBeenCalledTimes(2);
      expect(announce).toHaveBeenLastCalledWith('Total rent. Error: Enter a positive amount.', {
        queue: true,
      });
    });

    it('does not announce again for re-renders with the same error', async () => {
      const { rerender } = await render(<AppTextInput {...props} />);

      await rerender(<AppTextInput {...props} error="Enter an amount" />);
      await rerender(<AppTextInput {...props} value="1" error="Enter an amount" />);
      await rerender(<AppTextInput {...props} value="12" error="Enter an amount" />);
      await rerender(<AppTextInput {...props} label="Monthly rent" error="Enter an amount" />);

      expect(announce).toHaveBeenCalledTimes(1);
    });

    it('does not announce when the error clears', async () => {
      const { rerender } = await render(<AppTextInput {...props} />);

      await rerender(<AppTextInput {...props} error="Enter an amount" />);
      await rerender(<AppTextInput {...props} />);

      expect(announce).toHaveBeenCalledTimes(1);
    });

    it('announces again when a cleared error returns', async () => {
      const { rerender } = await render(<AppTextInput {...props} error="Enter an amount" />);

      await rerender(<AppTextInput {...props} />);
      await rerender(<AppTextInput {...props} error="Enter an amount" />);

      expect(announce).toHaveBeenCalledTimes(1);
      expect(announce).toHaveBeenCalledWith('Total rent. Error: Enter an amount.', {
        queue: true,
      });
    });

    it('uses the current label in the announcement', async () => {
      const { rerender } = await render(<AppTextInput {...props} />);

      await rerender(<AppTextInput {...props} label="Monthly rent" error="Enter an amount" />);

      expect(announce).toHaveBeenCalledWith('Monthly rent. Error: Enter an amount.', {
        queue: true,
      });
    });
  });

  describe('types', () => {
    it('rejects props outside the approved API at compile time', () => {
      // Type-only check. If one of these ever compiles, its directive becomes unused and
      // `npm run typecheck` fails.
      const rejected = () => (
        <>
          {/* @ts-expect-error style is owned by the component. */}
          <AppTextInput label="Name" value="" onChangeText={jest.fn()} style={{ height: 20 }} />
          {/* @ts-expect-error font scaling cannot be disabled. */}
          <AppTextInput label="Name" value="" onChangeText={jest.fn()} allowFontScaling={false} />
          <AppTextInput
            label="Name"
            value=""
            onChangeText={jest.fn()}
            // @ts-expect-error font scaling cannot be capped.
            maxFontSizeMultiplier={1.2}
          />
          {/* @ts-expect-error secureTextEntry is not part of this task's API. */}
          <AppTextInput label="Name" value="" onChangeText={jest.fn()} secureTextEntry />
          {/* @ts-expect-error a visible label is required. */}
          <AppTextInput value="" onChangeText={jest.fn()} />
          {/* @ts-expect-error the value is controlled, so it is required. */}
          <AppTextInput label="Name" onChangeText={jest.fn()} />
        </>
      );

      expect(typeof rejected).toBe('function');
    });
  });
});
