import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const forbid = (...group) => ({
  'no-restricted-imports': ['error', { patterns: [{ group }] }],
});

export default tseslint.config(
  { ignores: ['dist', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  tseslint.configs.strict,
  { files: ['scripts/**'], languageOptions: { globals: { process: 'readonly' } } },
  {
    // Scoring has to stay plain functions that can be tested without a lane.
    files: ['src/rules/**'],
    rules: forbid('**/sim/**', '**/render/**', '**/ui/**', 'three', 'three/*', '@dimforge/*'),
  },
  {
    // The simulation runs headless in tests, so it cannot know how it is drawn.
    files: ['src/sim/**'],
    rules: forbid('**/render/**', '**/ui/**', 'three', 'three/*'),
  },
);
