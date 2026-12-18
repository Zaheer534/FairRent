import {
  NAME_CHARACTER_TABLES,
  validateCalculationName,
  validateOccupantName,
  validateRequiredName,
  validateRoomName,
} from '@/domain/names/validateName';

// Expected tables, copied from docs/PHASE0_DECISIONS.md ("Approved FR-103 scope and
// name-validation rules"). If the implementation's tables drift, these tests fail.
const PINNED_DEFAULT_IGNORABLE_RANGES: readonly (readonly [number, number])[] = [
  [0x00ad, 0x00ad],
  [0x034f, 0x034f],
  [0x061c, 0x061c],
  [0x115f, 0x1160],
  [0x17b4, 0x17b5],
  [0x180b, 0x180f],
  [0x200b, 0x200f],
  [0x202a, 0x202e],
  [0x2060, 0x206f],
  [0x3164, 0x3164],
  [0xfe00, 0xfe0f],
  [0xfeff, 0xfeff],
  [0xffa0, 0xffa0],
  [0xfff0, 0xfff8],
  [0x1bca0, 0x1bca3],
  [0x1d173, 0x1d17a],
  [0xe0000, 0xe0fff],
];
const SPACE_SEPARATORS = [
  0x0020, 0x00a0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008,
  0x2009, 0x200a, 0x202f, 0x205f, 0x3000,
];
const TRIM_SET = [...SPACE_SEPARATORS, 0xfeff];
// The 25 code points that ECMAScript String.prototype.trim() removes.
const ECMASCRIPT_TRIM_CODE_POINTS = [
  0x0009, 0x000a, 0x000b, 0x000c, 0x000d, 0x0020, 0x00a0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003,
  0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000,
  0xfeff,
];
const REJECTED_BY_STEP_1 = [0x0009, 0x000a, 0x000b, 0x000c, 0x000d, 0x2028, 0x2029];
const EXPLICITLY_ALLOWED = [0x061c, 0x200c, 0x200d, 0x200e, 0x200f];

function rejectedCodePoints(): number[] {
  const codePoints: number[] = [];
  for (const [first, last] of NAME_CHARACTER_TABLES.rejectedRanges) {
    for (let codePoint = first; codePoint <= last; codePoint += 1) codePoints.push(codePoint);
  }
  return codePoints;
}

function isSurrogate(codePoint: number): boolean {
  return codePoint >= 0xd800 && codePoint <= 0xdfff;
}

function inRanges(codePoint: number, ranges: readonly (readonly [number, number])[]): boolean {
  return ranges.some(([first, last]) => codePoint >= first && codePoint <= last);
}

const hex = (codePoint: number) => `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`;
const char = (codePoint: number) => String.fromCodePoint(codePoint);

describe('name character tables', () => {
  it('pins the rejected code points to the approved list', () => {
    expect(NAME_CHARACTER_TABLES.rejectedRanges).toEqual([
      [0x0000, 0x001f],
      [0x007f, 0x009f],
      [0x2028, 0x2028],
      [0x2029, 0x2029],
      [0x202a, 0x202e],
      [0x2066, 0x2069],
      [0x206a, 0x206f],
    ]);
  });

  it('pins the trim set to the 17 space separators and U+FEFF', () => {
    expect([...NAME_CHARACTER_TABLES.trimmedCodePoints].sort((a, b) => a - b)).toEqual(
      [...TRIM_SET].sort((a, b) => a - b),
    );
  });

  it('pins the BLANK table to the Unicode 17.0 default-ignorables, the spaces and U+2800', () => {
    expect(NAME_CHARACTER_TABLES.blankRanges).toEqual([
      ...PINNED_DEFAULT_IGNORABLE_RANGES,
      [0x0020, 0x0020],
      [0x00a0, 0x00a0],
      [0x1680, 0x1680],
      [0x2000, 0x200a],
      [0x202f, 0x202f],
      [0x205f, 0x205f],
      [0x3000, 0x3000],
      [0x2800, 0x2800],
    ]);
  });

  // Cross-checks against the Unicode data of the Node runtime running the tests. The
  // implementation itself never uses these lookups.
  const nodeUnicode = (process.versions as Record<string, string | undefined>).unicode;
  const onUnicode17 = nodeUnicode === '17.0' ? it : it.skip;

  onUnicode17('matches Default_Ignorable_Code_Point in Node (Unicode 17.0)', () => {
    const property = new RegExp('^\\p{Default_Ignorable_Code_Point}$', 'u');
    const fromNode: number[] = [];
    for (let codePoint = 0; codePoint <= 0x10ffff; codePoint += 1) {
      if (!isSurrogate(codePoint) && property.test(char(codePoint))) fromNode.push(codePoint);
    }
    const pinned = PINNED_DEFAULT_IGNORABLE_RANGES.flatMap(([first, last]) =>
      Array.from({ length: last - first + 1 }, (_, offset) => first + offset),
    );
    expect(fromNode.map(hex)).toEqual(pinned.map(hex));
  });

  onUnicode17('matches the space separators (Zs) in Node (Unicode 17.0)', () => {
    const property = new RegExp('^\\p{gc=Zs}$', 'u');
    const spaces: number[] = [];
    for (let codePoint = 0; codePoint <= 0x10ffff; codePoint += 1) {
      if (!isSurrogate(codePoint) && property.test(char(codePoint))) spaces.push(codePoint);
    }
    expect(spaces).toEqual(SPACE_SEPARATORS);
  });

  it('lists the 25 code points that Node trim() removes', () => {
    const removed: number[] = [];
    for (let codePoint = 0; codePoint <= 0x10ffff; codePoint += 1) {
      if (!isSurrogate(codePoint) && `${char(codePoint)}x`.trim() === 'x') removed.push(codePoint);
    }
    expect(removed).toEqual(ECMASCRIPT_TRIM_CODE_POINTS);
  });

  it('after step 1, trims exactly what Node trim() removes', () => {
    const rejected = new Set(rejectedCodePoints());
    const trimAfterStep1 = ECMASCRIPT_TRIM_CODE_POINTS.filter(
      (codePoint) => !rejected.has(codePoint),
    );
    expect(trimAfterStep1).toEqual([...TRIM_SET].sort((a, b) => a - b));
  });
});

describe('validateRequiredName', () => {
  it('is used for calculation and room names', () => {
    expect(validateCalculationName).toBe(validateRequiredName);
    expect(validateRoomName).toBe(validateRequiredName);
  });

  describe('step 1: rejected characters', () => {
    it.each(rejectedCodePoints().map((codePoint) => [hex(codePoint), codePoint]))(
      'rejects %s inside a visible name',
      (_label, codePoint) => {
        expect(validateRequiredName(`A${char(codePoint)}B`)).toEqual({
          ok: false,
          issues: [{ code: 'invalid_character', path: [], params: { codePoint: hex(codePoint) } }],
        });
      },
    );

    it.each(REJECTED_BY_STEP_1.map((codePoint) => [hex(codePoint), codePoint]))(
      'rejects %s at the start or end instead of trimming it',
      (_label, codePoint) => {
        expect(validateRequiredName(`${char(codePoint)}Room`).ok).toBe(false);
        expect(validateRequiredName(`Room${char(codePoint)}`).ok).toBe(false);
      },
    );

    it('rejects U+0085 (NEL), although trim() does not remove it', () => {
      expect('\u0085'.trim()).toBe('\u0085');
      expect(validateRequiredName('Room\u0085')).toEqual({
        ok: false,
        issues: [{ code: 'invalid_character', path: [], params: { codePoint: 'U+0085' } }],
      });
    });

    it.each([
      ['a lone high surrogate', '\ud800', 'U+D800'],
      ['a high surrogate at the end', 'Room\udbff', 'U+DBFF'],
      ['a high surrogate followed by a letter', '\ud83dA', 'U+D83D'],
      ['a lone low surrogate', 'a\udc00', 'U+DC00'],
      ['two high surrogates', '\ud83d\ud83d\ude00', 'U+D83D'],
    ])('rejects %s', (_label, input, codePoint) => {
      expect(validateRequiredName(input)).toEqual({
        ok: false,
        issues: [{ code: 'invalid_character', path: [], params: { codePoint } }],
      });
    });

    it('rejects a line break', () => {
      expect(validateRequiredName('Bob\n').ok).toBe(false);
    });

    it('rejects U+202E (right-to-left override) and an isolate pair', () => {
      expect(validateRequiredName('Ali\u202E').ok).toBe(false);
      expect(validateRequiredName('Ann\u2066x\u2069').ok).toBe(false);
    });

    it('checks rejected characters before trimming and blank detection', () => {
      expect(validateRequiredName('   \t   ')).toEqual({
        ok: false,
        issues: [{ code: 'invalid_character', path: [], params: { codePoint: 'U+0009' } }],
      });
    });
  });

  describe('explicitly allowed format characters', () => {
    it.each(EXPLICITLY_ALLOWED.map((codePoint) => [hex(codePoint), codePoint]))(
      'keeps %s inside a visible name',
      (_label, codePoint) => {
        const name = `A${char(codePoint)}B`;
        expect(validateRequiredName(name)).toEqual({ ok: true, value: name });
      },
    );
  });

  describe('steps 2 and 3: NFC and trimming', () => {
    it('normalizes to NFC', () => {
      expect(validateRequiredName('e\u0301')).toEqual({ ok: true, value: '\u00e9' });
    });

    it.each(TRIM_SET.map((codePoint) => [hex(codePoint), codePoint]))(
      'trims %s at the start and end',
      (_label, codePoint) => {
        const space = char(codePoint);
        expect(validateRequiredName(`${space}Room${space}`)).toEqual({ ok: true, value: 'Room' });
      },
    );

    it('preserves internal spaces', () => {
      expect(validateRequiredName('  Room  A  ')).toEqual({ ok: true, value: 'Room  A' });
    });

    it('does not trim U+200B, U+2060 or U+180E', () => {
      expect(validateRequiredName('\u200BRoom\u2060\u180E')).toEqual({
        ok: true,
        value: '\u200BRoom\u2060\u180E',
      });
    });

    it('keeps U+FEFF inside a name', () => {
      expect(validateRequiredName('\uFEFFA\uFEFFB\uFEFF')).toEqual({ ok: true, value: 'A\uFEFFB' });
    });
  });

  describe('step 4: blank names', () => {
    it.each([
      ['empty', ''],
      ['only spaces', '   '],
      ['only ZWNJ', '\u200C'],
      ['only ZWJ', '\u200D'],
      ['only RLM', '\u200F'],
      ['only U+FE0F', '\uFE0F'],
      ['only U+3164 HANGUL FILLER', '\u3164'],
      ['U+200B with U+00A0', '\u200B\u00A0'],
      ['only U+2800 BRAILLE PATTERN BLANK', '\u2800'],
      ['only U+180E', '\u180E'],
      ['only U+200B', '\u200B'],
      ['only U+2060', '\u2060'],
      ['U+FEFF inside otherwise blank text', '\u200B\uFEFF\u200B'],
      ['an emoji tag sequence without its base', '\u{E0067}\u{E0062}\u{E007F}'],
    ])('fails with `required` for a name that is %s', (_label, input) => {
      expect(validateRequiredName(input)).toEqual({
        ok: false,
        issues: [{ code: 'required', path: [] }],
      });
    });

    it('reports a long blank name as `required`, not `too_long`', () => {
      expect(validateRequiredName('\u200B'.repeat(61))).toEqual({
        ok: false,
        issues: [{ code: 'required', path: [] }],
      });
    });

    describe('BLANK range boundaries', () => {
      const blankRanges = NAME_CHARACTER_TABLES.blankRanges;
      const rejected = new Set(rejectedCodePoints());
      const insideCases = blankRanges.flatMap(([first, last]) =>
        first === last ? [first] : [first, last],
      );
      const outsideCases = blankRanges
        .flatMap(([first, last]) => [first - 1, last + 1])
        .filter(
          (codePoint) =>
            codePoint >= 0 &&
            codePoint <= 0x10ffff &&
            !isSurrogate(codePoint) &&
            !inRanges(codePoint, blankRanges),
        );

      it.each(insideCases.map((codePoint) => [hex(codePoint), codePoint]))(
        '%s alone is blank (or rejected in step 1)',
        (_label, codePoint) => {
          const expected = rejected.has(codePoint) ? 'invalid_character' : 'required';
          const result = validateRequiredName(char(codePoint));
          expect(result.ok).toBe(false);
          expect(result.ok ? undefined : result.issues[0].code).toBe(expected);
        },
      );

      it.each(outsideCases.map((codePoint) => [hex(codePoint), codePoint]))(
        '%s alone, just outside a BLANK range, is visible (or rejected in step 1)',
        (_label, codePoint) => {
          const result = validateRequiredName(char(codePoint));
          if (rejected.has(codePoint)) {
            expect(result.ok).toBe(false);
          } else {
            expect(result).toEqual({ ok: true, value: char(codePoint).normalize('NFC') });
          }
        },
      );
    });
  });

  describe('visible names and approved examples', () => {
    it.each([
      ['an emoji ZWJ sequence', '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'],
      ['an emoji tag sequence', '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}'],
      ['Persian with ZWNJ', '\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0645'],
      ['Arabic with RLM', '\u200F\u0623\u062D\u0645\u062F'],
      ['Urdu', '\u06A9\u0645\u0631\u06C1'],
      ['Devanagari with a conjunct', '\u0915\u094D\u0937'],
      ['a lone combining mark', '\u0301'],
      ['a private-use character', '\uF8FF'],
      ['an emoji with a variation selector', '\u2764\uFE0F'],
    ])('accepts %s unchanged', (_label, name) => {
      expect(validateRequiredName(name)).toEqual({ ok: true, value: name });
    });
  });

  describe('step 5: length in code points', () => {
    it('accepts 60 code points and rejects 61', () => {
      expect(validateRequiredName('a'.repeat(60)).ok).toBe(true);
      expect(validateRequiredName('a'.repeat(61))).toEqual({
        ok: false,
        issues: [{ code: 'too_long', path: [], params: { max: 60 } }],
      });
    });

    it('counts code points, not UTF-16 code units', () => {
      expect(validateRequiredName('\u{1F600}'.repeat(60)).ok).toBe(true);
      expect(validateRequiredName('\u{1F600}'.repeat(61)).ok).toBe(false);
    });

    it('counts joiners and the members of an emoji sequence', () => {
      const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'; // 5 code points
      expect(validateRequiredName(family.repeat(12)).ok).toBe(true);
      expect(validateRequiredName(`${family.repeat(12)}a`).ok).toBe(false);
    });

    it('counts after NFC and trimming', () => {
      expect(validateRequiredName(` ${'e\u0301'.repeat(60)} `)).toEqual({
        ok: true,
        value: '\u00e9'.repeat(60),
      });
    });
  });
});

describe('validateOccupantName', () => {
  it.each([
    ['null', null],
    ['empty', ''],
    ['only spaces', '   '],
    ['only U+200B', '\u200B'],
    ['only U+2800', '\u2800'],
  ])('returns null for a name that is %s', (_label, input) => {
    expect(validateOccupantName(input)).toEqual({ ok: true, value: null });
  });

  it('returns the normalized, trimmed name', () => {
    expect(validateOccupantName('  Ali  ')).toEqual({ ok: true, value: 'Ali' });
    expect(validateOccupantName('Jose\u0301')).toEqual({ ok: true, value: 'Jos\u00e9' });
  });

  it('applies the same rejections and length limit as required names', () => {
    expect(validateOccupantName('Ali\n').ok).toBe(false);
    expect(validateOccupantName('Ali\u202E').ok).toBe(false);
    expect(validateOccupantName('a'.repeat(61))).toEqual({
      ok: false,
      issues: [{ code: 'too_long', path: [], params: { max: 60 } }],
    });
  });
});
