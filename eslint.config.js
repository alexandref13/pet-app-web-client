import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Axios só em data/datasource (docs/arquitetura.md)
const AXIOS_ONLY_IN_DATASOURCE = { name: 'axios', message: 'Axios só em data/datasource/.' };
// Sentry só no adaptador; o resto do app usa a fachada. Tipos podem ser importados em qualquer lugar.
const SENTRY_ONLY_IN_ADAPTER = ['@sentry/react', '@sentry/browser'].map((name) => ({
  name,
  allowTypeImports: true,
  message: 'Sentry só em src/app/adapters/sentry-error-reporter.ts (use errorReporter de @/shared/error-reporter/error-reporter).',
}));

export default tseslint.config(
  { ignores: ['dist', 'coverage'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, reactHooks.configs.flat.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-refresh': reactRefresh },
    rules: {
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-restricted-imports': ['error', { paths: [AXIOS_ONLY_IN_DATASOURCE, ...SENTRY_ONLY_IN_ADAPTER] }],
    },
  },
  {
    // Datasource pode importar o axios, mas o Sentry continua restrito
    files: ['src/data/datasource/**/*.ts', 'src/modules/*/data/datasource/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { paths: SENTRY_ONLY_IN_ADAPTER }] },
  },
  {
    // O adaptador do Sentry é o único que importa o SDK; o axios segue restrito
    files: ['src/app/adapters/sentry-error-reporter.ts'],
    rules: { 'no-restricted-imports': ['error', { paths: [AXIOS_ONLY_IN_DATASOURCE] }] },
  },
  {
    // Testes podem importar o axios; o SDK do Sentry só no teste do próprio adaptador (tipos podem em todos)
    files: ['src/test/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { paths: SENTRY_ONLY_IN_ADAPTER }] },
  },
  {
    files: ['src/test/app/adapters/sentry-error-reporter*.test.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
);
