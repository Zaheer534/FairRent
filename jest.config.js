// Jest configuration for FairRent.
// Tests live in the separate tests/ tree (docs/ARCHITECTURE.md §5.7).
// The jest-expo preset maps the tsconfig.json "paths" alias (@/* -> src/*) automatically,
// so the alias is defined only once, in tsconfig.json.
// Note: the jest-expo preset sets passWithNoTests: true. Set passWithNoTests: false here when
// the first permanent test is added, so a broken testMatch cannot pass silently.
/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/tests/**/*.{test,spec}.{ts,tsx}'],
};
