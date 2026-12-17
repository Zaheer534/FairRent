// ESLint flat config for FairRent.
// Architecture boundaries follow docs/ARCHITECTURE.md §5.3.
// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

const REACT_PACKAGES = [
  'react',
  'react/*',
  'react-dom',
  'react-native',
  'react-native/*',
  'react-native-*',
];
const EXPO_PACKAGES = ['expo', 'expo/*', 'expo-*', '@expo/*']; // includes expo-sqlite
const REDUX_PACKAGES = ['@reduxjs/toolkit', '@reduxjs/toolkit/*', 'react-redux'];
const SQLITE_PACKAGES = ['expo-sqlite', 'expo-sqlite/*'];
const ZOD_PACKAGES = ['zod', 'zod/*']; // Zod schemas are boundary-owned (OD-07)

const restrictPackages = (files, group, message) => ({
  files,
  rules: {
    'no-restricted-imports': ['error', { patterns: [{ group, message }] }],
  },
});

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'web-build/*', '.expo/*', 'coverage/*'],
  },

  // Resolve the tsconfig.json "paths" alias (@/* -> src/*) so the boundary rules below
  // also apply to aliased imports. Merged with Expo's existing node resolver settings.
  // The project path is relative to the directory ESLint runs from (the project root).
  {
    settings: {
      'import/resolver': {
        typescript: { project: './tsconfig.json' },
      },
    },
  },

  // Folder-to-folder boundaries (resolved file paths, so relative and alias imports are covered).
  {
    rules: {
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/domain',
              from: ['./src', './app'],
              except: ['./domain'],
              message: 'src/domain may import only other src/domain modules (ARCHITECTURE §5.3).',
            },
            {
              target: './src/application',
              from: [
                './src/db',
                './src/sharing',
                './src/store',
                './src/features',
                './src/ui',
                './app',
              ],
              message:
                'src/application must not import infrastructure, store, features, UI, or app (ARCHITECTURE §5.3).',
            },
            {
              target: ['./src/db', './src/sharing'],
              from: ['./src/features', './src/ui', './src/store', './app'],
              message:
                'src/db and src/sharing must not import features, UI, store, or app (ARCHITECTURE §5.3).',
            },
            {
              target: './src/store',
              from: ['./src/db', './src/sharing', './src/features', './src/ui', './app'],
              message:
                'src/store must not import db/sharing implementations, features, UI, or app (ARCHITECTURE §5.3).',
            },
            {
              target: './src/features',
              from: ['./src/db', './src/sharing'],
              message:
                'Features must not import db/sharing implementations directly; use application use cases (ARCHITECTURE §5.3).',
            },
            {
              target: './src/ui',
              from: ['./src', './app'],
              except: ['./ui', './hooks', './utils', './constants'],
              message:
                'src/ui may import only src/ui, src/hooks, src/utils, and src/constants (ARCHITECTURE §5.3).',
            },
            {
              target: ['./src/hooks', './src/utils', './src/constants'],
              from: ['./src', './app'],
              except: ['./hooks', './utils', './constants'],
              message:
                'src/hooks, src/utils, and src/constants may import only each other and generic libraries (ARCHITECTURE §5.3).',
            },
            {
              target: './app',
              from: ['./src/db', './src/sharing'],
              message:
                'Route files must not import db/sharing implementations directly (ARCHITECTURE §5.3).',
            },
          ],
        },
      ],
    },
  },

  // Package boundaries (match the import specifier, so they apply to any import form).
  restrictPackages(
    ['src/domain/**'],
    [...REACT_PACKAGES, ...EXPO_PACKAGES, ...REDUX_PACKAGES, ...ZOD_PACKAGES],
    'src/domain must stay pure TypeScript: no React, React Native, Expo, Redux, SQLite, or Zod (ARCHITECTURE §5.3; Zod schemas are boundary-owned, OD-07).',
  ),
  restrictPackages(
    ['src/application/**'],
    [...REACT_PACKAGES, ...EXPO_PACKAGES, ...REDUX_PACKAGES],
    'src/application holds use cases and interfaces only: no React, React Native, Expo, Redux, or SQLite (ARCHITECTURE §5.3).',
  ),
  restrictPackages(
    ['src/ui/**'],
    [...REDUX_PACKAGES, ...SQLITE_PACKAGES],
    'Shared UI must not use Redux or SQLite; receive data through props (ARCHITECTURE §5.3).',
  ),
  restrictPackages(
    ['src/features/**'],
    SQLITE_PACKAGES,
    'Features must not access SQLite directly; use application use cases (ARCHITECTURE §5.3).',
  ),

  // Must stay last: turns off stylistic rules that conflict with Prettier.
  prettierConfig,
]);
