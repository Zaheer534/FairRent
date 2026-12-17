import { colors, type ColorToken } from '@/ui/theme';

// WCAG 2.x contrast ratio for opaque #RRGGBB colours.
// https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
const WCAG_AA_NORMAL_TEXT = 4.5;
// WCAG 2.2 SC 1.4.11: boundaries of user-interface components and their states.
const WCAG_AA_NON_TEXT = 3;

function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) {
    throw new Error(`Expected an opaque #RRGGBB colour, received ${hex}`);
  }
  const [red, green, blue] = match.slice(1).map((channel) => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (a, b) => b - a,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

describe('contrastRatio helper', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    // Order of arguments does not matter.
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
  });

  it('rejects colours it cannot evaluate', () => {
    expect(() => contrastRatio('#FFF', '#000000')).toThrow();
  });
});

describe('semantic colour contrast (WCAG AA, normal text)', () => {
  // Every text colour AppText offers, on each surface it is expected to appear on, plus
  // AppButton labels and spinners (accent on surface; textOnAccent on accent and on
  // accentPressed; accentPressed on surface for the pressed secondary label).
  // Excluded: `border` is a decorative divider, not text or a control boundary; and
  // disabledText on disabledBackground, because WCAG 2.2 SC 1.4.3 exempts inactive controls.
  const textPairs: [ColorToken, ColorToken][] = [
    ['textPrimary', 'background'],
    ['textPrimary', 'surface'],
    ['textSecondary', 'background'],
    ['textSecondary', 'surface'],
    ['accent', 'background'],
    ['accent', 'surface'],
    ['error', 'background'],
    ['error', 'surface'],
    ['success', 'background'],
    ['success', 'surface'],
    ['textOnAccent', 'accent'],
    ['textOnAccent', 'accentPressed'],
    ['accentPressed', 'surface'],
  ];

  it.each(textPairs)('%s on %s meets 4.5:1', (foreground, background) => {
    expect(contrastRatio(colors[foreground], colors[background])).toBeGreaterThanOrEqual(
      WCAG_AA_NORMAL_TEXT,
    );
  });
});

describe('semantic colour contrast (WCAG AA, non-text UI components)', () => {
  // Boundaries that identify a control or its state, on the surfaces they appear on:
  // AppTextInput's default outline (inputBorder), focused outline (accent) and error outline.
  // The field sits on `surface`; its outline also borders the screen `background`.
  const componentPairs: [ColorToken, ColorToken][] = [
    ['inputBorder', 'surface'],
    ['inputBorder', 'background'],
    ['accent', 'surface'],
    ['error', 'surface'],
  ];

  it.each(componentPairs)('%s on %s meets 3:1', (foreground, background) => {
    expect(contrastRatio(colors[foreground], colors[background])).toBeGreaterThanOrEqual(
      WCAG_AA_NON_TEXT,
    );
  });
});
