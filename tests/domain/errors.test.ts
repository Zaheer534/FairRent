import { DomainError, fail, issue, ok, prefixIssues } from '@/domain/errors';

describe('validation results', () => {
  it('builds success and failure results', () => {
    expect(ok(5)).toEqual({ ok: true, value: 5 });
    expect(fail([issue('required')])).toEqual({
      ok: false,
      issues: [{ code: 'required', path: [] }],
    });
  });

  it('includes params only when given', () => {
    expect(issue('too_long', ['name'], { max: 60 })).toEqual({
      code: 'too_long',
      path: ['name'],
      params: { max: 60 },
    });
    expect(issue('required', ['name'])).not.toHaveProperty('params');
  });

  it('prefixes issue paths without changing the originals', () => {
    const original = [issue('required', ['name'])];
    expect(prefixIssues(['rooms', 2], original)).toEqual([
      { code: 'required', path: ['rooms', 2, 'name'] },
    ]);
    expect(original[0].path).toEqual(['name']);
  });
});

describe('DomainError', () => {
  it('carries a code and is an Error', () => {
    const error = new DomainError('negative_amount', 'Negative amounts cannot be formatted.');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('DomainError');
    expect(error.code).toBe('negative_amount');
  });
});
