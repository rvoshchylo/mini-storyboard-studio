import js from '@eslint/js';
import tanstackQuery from '@tanstack/eslint-plugin-query';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const layer = (files, group, message) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group, message }] }] },
});

export default tseslint.config(
  { ignores: ['**/dist', '**/node_modules'] },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
  },
  {
    files: ['web/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { globals: globals.browser },
    rules: reactHooks.configs.recommended.rules,
  },
  ...tanstackQuery.configs['flat/recommended'],
  layer(
    ['shared/**/*.ts'],
    ['node:*', 'react', '**/server/**', '**/web/**'],
    'shared/ holds only types and pure functions.',
  ),
  layer(
    ['server/src/domain/**/*.ts'],
    ['node:*', 'fastify', '**/services/**', '**/infra/**', '**/http/**'],
    'domain/ must not know about I/O or services.',
  ),
  layer(
    ['server/src/services/**/*.ts'],
    ['node:fs', 'node:fs/*', 'fastify', '**/infra/**', '**/http/**'],
    'services/ work through ports, without HTTP or files.',
  ),
  layer(['web/src/**/*.{ts,tsx}'], ['**/server/**'], 'web/ talks to the server only through api.ts.'),
);
