import { parseArea, validateAreaMilliunits } from '@/domain/area/parseArea';

describe('parseArea', () => {
  it.each([
    ['120', 120000],
    ['125.375', 125375],
    ['120,5', 120500],
    ['0.001', 1],
    ['.5', 500],
    ['999999999999.999', 999999999999999],
    ['\u09E7\u09E8\u09E6', 120000],
  ])('parses %j as %i milliunits', (text, expected) => {
    expect(parseArea(text)).toEqual({ ok: true, value: expected });
  });

  it.each(['0', '0.000', '.0'])('rejects zero area: %j', (text) => {
    expect(parseArea(text)).toEqual({
      ok: false,
      issues: [{ code: 'out_of_range', path: [], params: { min: 1 } }],
    });
  });

  it('rejects more than three decimal places without rounding', () => {
    expect(parseArea('1.2345')).toEqual({
      ok: false,
      issues: [{ code: 'too_many_fraction_digits', path: [], params: { max: 3 } }],
    });
  });

  it('rejects 13 digits before the separator', () => {
    expect(parseArea('1000000000000')).toEqual({
      ok: false,
      issues: [{ code: 'too_many_integer_digits', path: [], params: { max: 12 } }],
    });
  });

  it('applies the money grouping and character rules', () => {
    expect(parseArea('1 200').ok).toBe(false);
    expect(parseArea('-5').ok).toBe(false);
    expect(parseArea('').ok).toBe(false);
  });
});

describe('validateAreaMilliunits', () => {
  it.each([1, 120000, 10 ** 15 - 1])('accepts %i', (area) => {
    expect(validateAreaMilliunits(area)).toEqual([]);
  });

  it.each([0, -1, 10 ** 15])('rejects %i as out of range', (area) => {
    expect(validateAreaMilliunits(area)).toEqual([
      { code: 'out_of_range', path: [], params: { min: 1, maxExclusive: 10 ** 15 } },
    ]);
  });

  it.each([1.5, Number.NaN, 2 ** 53])('rejects %p as not a safe integer', (area) => {
    expect(validateAreaMilliunits(area)).toEqual([{ code: 'not_integer', path: [] }]);
  });
});
