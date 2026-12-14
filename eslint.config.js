import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import unusedImports from 'eslint-plugin-unused-imports';
import stylistic from '@stylistic/eslint-plugin';
import { strictInteractionsPlugin } from './eslint-rules/strict-interactions.js';

export default tseslint.config(
  {
    ignores: ['dist/**', 'storybook-static/**', 'node_modules/**', 'public/**', '**/vitest-results.json'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'jsx-a11y': jsxA11y,
      'unused-imports': unusedImports,
      '@stylistic': stylistic,
      'strict-interactions': strictInteractionsPlugin,
    },
    languageOptions: {
      ecmaVersion: 2020,
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-hooks/set-state-in-effect': 'off', // In React 19 / RC experimental rule; disabled for standard effect patterns
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      ...jsxA11y.configs.recommended.rules,

      // Core Best Practices
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      curly: ['error', 'all'],
      'no-debugger': 'error',
      'no-nested-ternary': 'error',
      'no-var': 'error',
      'prefer-const': 'error',

      // Unused imports & clean imports - STRICT ERRORS
      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'error',
        {
          vars: 'all',
          varsIgnorePattern: '^_',
          args: 'after-used',
          argsIgnorePattern: '^_',
        },
      ],

      // TypeScript clean practices
      '@typescript-eslint/no-unused-vars': 'off', // Replaced by unused-imports/no-unused-vars
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-explicit-any': 'error',

      // Strict Public Action Methods & Event Handling Standards
      'strict-interactions/enforce-action-methods': 'error',

      // Strict Review-Friendly Formatting (Prettier-aligned, minimal-diff commits)
      '@stylistic/comma-dangle': ['error', 'always-multiline'],
      '@stylistic/semi': ['error', 'always'],
      '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
      '@stylistic/list-style': [
        'error',
        {
          overrides: {
            '()': 'off',
            '<>': 'off',
            '{}': {
              singleLine: { spacing: 'always' },
            },
            '[]': {
              singleLine: { spacing: 'never' },
            },
          },
        },
      ],
      '@stylistic/eol-last': ['error', 'always'],
      '@stylistic/no-trailing-spaces': 'error',
      '@stylistic/no-multiple-empty-lines': ['error', { max: 1, maxEOF: 0 }],

      // Domain Barrel Encapsulation (App Shell mounts ui/* directly and consumes store/widgets via #domains/<domain>)
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '#domains/*/store/*',
                '#domains/*/store/**',
                '#domains/*/widgets/*',
                '#domains/*/widgets/**',
                '#domains/*/state/*',
                '#domains/*/state/**',
                '#domains/*/services/*',
                '#domains/*/services/**',
                '#domains/*/utils/*',
                '#domains/*/utils/**',
              ],
              message:
                'Import shared domain stores/widgets from the domain public barrel (#domains/<domain>) instead of reaching into subfolders. Private state/, services/, and utils/ cannot be imported outside their domain.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-console': 'error',
    },
  },
  {
    files: ['src/domains/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '#domains/*/ui/*',
                '#domains/*/ui/**',
                '#domains/*/store/*',
                '#domains/*/store/**',
                '#domains/*/widgets/*',
                '#domains/*/widgets/**',
                '#domains/*/state/*',
                '#domains/*/state/**',
                '#domains/*/services/*',
                '#domains/*/services/**',
                '#domains/*/utils/*',
                '#domains/*/utils/**',
              ],
              message:
                'Cross-domain imports must go through the target domain public barrel (#domains/<domain>), which exports only store/ and widgets/.',
            },
            {
              group: ['../../*', '../../**'],
              message:
                'Do not use multi-level relative imports to escape a domain slice. Use path aliases (#domains/<domain>, #shared/*) instead.',
            },
          ],
        },
      ],
    },
  },
  {
    // Lean Initial Bundle Guard: prevent eagerly loaded entry/intro files from importing
    // heavy barrels (#shell, #shared/ui) before AppWorkspace lazy-loads.
    files: ['src/main.tsx', 'src/App.tsx', 'src/shell/AppErrorBoundary.tsx', 'src/domains/intro/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '#shell',
              message: 'Import leaf modules directly to keep AppWorkspace lazy-split.',
            },
            {
              name: '#shared/ui',
              message: 'Import leaf primitives directly to keep the initial bundle lean.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/stories/**/*.{ts,tsx}', '.storybook/**/*.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
);
