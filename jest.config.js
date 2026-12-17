// Jest configuration for FairRent.
// Tests live in the separate tests/ tree (docs/ARCHITECTURE.md §5.7).
// The jest-expo preset maps the tsconfig.json "paths" alias (@/* -> src/*) automatically,
// so the alias is defined only once, in tsconfig.json.
/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/tests/**/*.{test,spec}.{ts,tsx}'],
  // Overrides the jest-expo preset default (true) so a broken testMatch fails instead of passing.
  passWithNoTests: false,
};
