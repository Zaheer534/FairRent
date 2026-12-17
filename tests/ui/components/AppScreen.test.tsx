import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { DeviceEventEmitter, Platform } from 'react-native';

import { AppScreen } from '@/ui/components/AppScreen';
import { AppText } from '@/ui/components/AppText';
import { colors, spacing } from '@/ui/theme';

const SCREEN = 'screen';

function renderScreen(props: Partial<Parameters<typeof AppScreen>[0]> = {}) {
  return render(
    <AppScreen testID={SCREEN} {...props}>
      <AppText>Screen content</AppText>
    </AppScreen>,
  );
}

const getSafeArea = () => screen.getByTestId(SCREEN);
const getKeyboardArea = () => screen.getByTestId(`${SCREEN}-keyboard`);
const getContent = () => screen.getByTestId(`${SCREEN}-content`);

// Simulates the keyboard through React Native's public Keyboard events: the wrapper reports its
// layout, then the keyboard appears with its top edge at `keyboardTop` (screen coordinates).
async function showKeyboard(event: 'keyboardWillShow' | 'keyboardDidShow', keyboardTop: number) {
  await fireEvent(getKeyboardArea(), 'layout', {
    // `persist` is part of React's synthetic event API, which a real layout event provides.
    persist: () => undefined,
    nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } },
  });
  await act(async () => {
    DeviceEventEmitter.emit(event, {
      duration: 0,
      easing: 'keyboard',
      endCoordinates: { screenX: 0, screenY: keyboardTop, width: 400, height: 800 - keyboardTop },
      startCoordinates: { screenX: 0, screenY: 800, width: 400, height: 0 },
      isEventFromThisApp: true,
    });
  });
}

describe('AppScreen', () => {
  afterEach(() => {
    // Undoes jest.replaceProperty(Platform, 'OS', ...) used by the Android test.
    jest.restoreAllMocks();
  });

  describe('content', () => {
    it('renders its children', async () => {
      await renderScreen();

      expect(screen.getByText('Screen content')).toBeOnTheScreen();
    });

    it('uses testID for the screen and derives IDs for its inner areas', async () => {
      await renderScreen();

      expect(getSafeArea()).toBeOnTheScreen();
      expect(getKeyboardArea()).toBeOnTheScreen();
      expect(getContent()).toBeOnTheScreen();
    });

    it('adds no inner test IDs when no testID is given', async () => {
      await render(
        <AppScreen>
          <AppText>Screen content</AppText>
        </AppScreen>,
      );

      expect(screen.queryByTestId(/-keyboard$|-content$/)).toBeNull();
      expect(screen.getByText('Screen content')).toBeOnTheScreen();
    });

    it('uses the background colour token for the whole screen', async () => {
      await renderScreen();

      expect(getSafeArea()).toHaveStyle({ flex: 1, backgroundColor: colors.background });
    });
  });

  describe('scrolling', () => {
    it('scrolls by default, keeping taps working while the keyboard is open', async () => {
      await renderScreen();

      const content = getContent();
      expect(content.type).toBe('RCTScrollView');
      expect(content).toHaveProp('keyboardShouldPersistTaps', 'handled');
    });

    it('lets scrollable content grow to fill the screen, with token padding', async () => {
      await renderScreen();

      expect(getContent().props.contentContainerStyle).toEqual(
        expect.objectContaining({ flexGrow: 1, padding: spacing.lg }),
      );
    });

    it('renders a plain View with the same layout when scrollable is false', async () => {
      await renderScreen({ scrollable: false });

      const content = getContent();
      expect(content.type).toBe('View');
      expect(content).toHaveStyle({ flex: 1, flexGrow: 1, padding: spacing.lg });
      expect(JSON.stringify(screen.toJSON())).not.toContain('"type":"RCTScrollView"');
      expect(screen.getByText('Screen content')).toBeOnTheScreen();
    });
  });

  describe('safe area', () => {
    it('respects all four edges by default', async () => {
      await renderScreen();

      expect(getSafeArea().props.edges).toEqual({
        top: 'additive',
        right: 'additive',
        bottom: 'additive',
        left: 'additive',
      });
    });

    it('passes custom edges through', async () => {
      await renderScreen({ edges: ['left', 'right', 'bottom'] });

      expect(getSafeArea().props.edges).toEqual({
        top: 'off',
        right: 'additive',
        bottom: 'additive',
        left: 'additive',
      });
    });
  });

  describe('keyboard avoidance', () => {
    it('uses padding behaviour, with no padding before the keyboard appears', async () => {
      await renderScreen();

      expect(getKeyboardArea()).toHaveStyle({ flex: 1, paddingBottom: 0 });
    });

    it('pads the bottom by the keyboard overlap on iOS, with a default offset of 0', async () => {
      await renderScreen();

      await showKeyboard('keyboardWillShow', 500);

      // Screen bottom 800, keyboard top 500: 300 overlap.
      expect(getKeyboardArea()).toHaveStyle({ paddingBottom: 300 });
    });

    it('subtracts keyboardVerticalOffset from the overlap', async () => {
      await renderScreen({ keyboardVerticalOffset: 100 });

      await showKeyboard('keyboardWillShow', 500);

      // Offset 100 moves the keyboard top to 400 in the view's coordinates: 400 overlap.
      expect(getKeyboardArea()).toHaveStyle({ paddingBottom: 400 });
    });

    it('uses the same padding behaviour on Android', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      await renderScreen();

      await showKeyboard('keyboardDidShow', 500);

      expect(getKeyboardArea()).toHaveStyle({ paddingBottom: 300 });
    });

    it('removes the padding when the keyboard hides', async () => {
      await renderScreen();
      await showKeyboard('keyboardWillShow', 500);
      expect(getKeyboardArea()).toHaveStyle({ paddingBottom: 300 });

      await act(async () => {
        DeviceEventEmitter.emit('keyboardWillHide', {
          duration: 0,
          easing: 'keyboard',
          endCoordinates: { screenX: 0, screenY: 800, width: 400, height: 0 },
          isEventFromThisApp: true,
        });
      });

      expect(getKeyboardArea()).toHaveStyle({ paddingBottom: 0 });
    });
  });

  describe('types', () => {
    it('rejects props outside the approved API at compile time', () => {
      // Type-only check. If one of these ever compiles, its directive becomes unused and
      // `npm run typecheck` fails.
      const rejected = () => (
        <>
          {/* @ts-expect-error style is owned by the component. */}
          <AppScreen style={{ padding: 0 }}>
            <AppText>Content</AppText>
          </AppScreen>
          {/* @ts-expect-error edges accepts only top, right, bottom and left. */}
          <AppScreen edges={['middle']}>
            <AppText>Content</AppText>
          </AppScreen>
          {/* @ts-expect-error children are required. */}
          <AppScreen />
        </>
      );

      expect(typeof rejected).toBe('function');
    });
  });
});
