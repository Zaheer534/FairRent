import { render, screen } from '@testing-library/react-native';

import { AppText, type AppTextColor, type AppTextVariant } from '@/ui/components/AppText';
import { colors, spacing, typography } from '@/ui/theme';

describe('AppText', () => {
  describe('defaults', () => {
    it('renders its text with the body variant and primary colour', async () => {
      // Given / When
      await render(<AppText>Total monthly rent</AppText>);

      // Then
      const text = screen.getByText('Total monthly rent');
      expect(text).toHaveStyle(typography.body);
      expect(text).toHaveStyle({ color: colors.textPrimary });
    });

    it('does not announce body text as a header', async () => {
      await render(<AppText>Plain body text</AppText>);

      expect(screen.queryByRole('header')).toBeNull();
    });
  });

  describe('typography variants', () => {
    const variantCases: [AppTextVariant, 'header' | undefined][] = [
      ['title', 'header'],
      ['heading', 'header'],
      ['body', undefined],
      ['label', undefined],
      ['caption', undefined],
    ];

    it('covers every typography token', () => {
      expect(variantCases.map(([variant]) => variant).sort()).toEqual(
        Object.keys(typography).sort(),
      );
    });

    it.each(variantCases)(
      'applies the %s typography token (expected role: %s)',
      async (variant, expectedRole) => {
        // Given / When
        await render(<AppText variant={variant}>Variant text</AppText>);

        // Then
        const text = screen.getByText('Variant text');
        expect(text).toHaveStyle(typography[variant]);
        expect(text.props.accessibilityRole).toBe(expectedRole);
      },
    );
  });

  describe('semantic colours', () => {
    const colorCases: [AppTextColor, string][] = [
      ['primary', colors.textPrimary],
      ['secondary', colors.textSecondary],
      ['accent', colors.accent],
      ['onAccent', colors.textOnAccent],
      ['error', colors.error],
      ['success', colors.success],
    ];

    it.each(colorCases)('maps %s to its semantic colour token', async (color, expected) => {
      await render(<AppText color={color}>Coloured text</AppText>);

      expect(screen.getByText('Coloured text')).toHaveStyle({ color: expected });
    });
  });

  describe('accessibility roles', () => {
    it('announces titles and headings as headers', async () => {
      await render(
        <>
          <AppText variant="title">New calculation</AppText>
          <AppText variant="heading">Rooms</AppText>
        </>,
      );

      expect(screen.getByRole('header', { name: 'New calculation' })).toBeOnTheScreen();
      expect(screen.getByRole('header', { name: 'Rooms' })).toBeOnTheScreen();
    });

    it('lets the caller override the automatic role with accessibilityRole', async () => {
      await render(
        <AppText variant="title" accessibilityRole="text">
          Not a header
        </AppText>,
      );

      expect(screen.queryByRole('header')).toBeNull();
      expect(screen.getByText('Not a header')).toHaveProp('accessibilityRole', 'text');
    });

    it('does not add the automatic role when the caller supplies role', async () => {
      await render(
        <AppText variant="heading" role="none">
          Decorative heading
        </AppText>,
      );

      const text = screen.getByText('Decorative heading');
      expect(text).toHaveProp('role', 'none');
      expect(text.props.accessibilityRole).toBeUndefined();
    });

    it('allows a non-header variant to be marked as a header', async () => {
      await render(
        <AppText variant="label" accessibilityRole="header">
          Section label
        </AppText>,
      );

      expect(screen.getByRole('header', { name: 'Section label' })).toBeOnTheScreen();
    });
  });

  describe('font scaling', () => {
    it('keeps font scaling enabled', async () => {
      await render(<AppText variant="caption">Scalable text</AppText>);

      expect(screen.getByText('Scalable text').props.allowFontScaling).not.toBe(false);
    });

    it('does not impose a maxFontSizeMultiplier by default', async () => {
      await render(<AppText>No cap</AppText>);

      expect(screen.getByText('No cap').props.maxFontSizeMultiplier).toBeUndefined();
    });

    it('passes a caller-supplied maxFontSizeMultiplier through', async () => {
      await render(<AppText maxFontSizeMultiplier={2}>Capped text</AppText>);

      expect(screen.getByText('Capped text')).toHaveProp('maxFontSizeMultiplier', 2);
    });

    it('rejects allowFontScaling at compile time', () => {
      // Never rendered: this checks the public type only. If AppTextProps ever accepts
      // allowFontScaling again, the directive becomes unused and `npm run typecheck` fails.
      const disableScaling = () => (
        // @ts-expect-error allowFontScaling is excluded from AppTextProps (ARCHITECTURE §5.5).
        <AppText allowFontScaling={false}>Fixed size</AppText>
      );

      expect(typeof disableScaling).toBe('function');
    });
  });

  describe('props pass-through', () => {
    it('combines caller styles with the variant and colour styles', async () => {
      await render(
        <AppText
          variant="caption"
          color="secondary"
          style={{ textAlign: 'center', marginTop: spacing.sm }}
        >
          Styled text
        </AppText>,
      );

      const text = screen.getByText('Styled text');
      expect(text).toHaveStyle(typography.caption);
      expect(text).toHaveStyle({ color: colors.textSecondary });
      expect(text).toHaveStyle({ textAlign: 'center', marginTop: spacing.sm });
    });

    it('forwards standard Text props', async () => {
      await render(
        <AppText numberOfLines={2} testID="summary-text" accessibilityLabel="Rent summary">
          Summary
        </AppText>,
      );

      const text = screen.getByTestId('summary-text');
      expect(text).toHaveProp('numberOfLines', 2);
      expect(screen.getByLabelText('Rent summary')).toBe(text);
      expect(text).toHaveTextContent('Summary');
    });
  });
});
