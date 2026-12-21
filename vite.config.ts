import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the built game works from any folder it is served from.
  base: './',
  // Whole throws and games take a second or two, and several times that on a busy computer.
  test: { include: ['tests/**/*.test.ts'], testTimeout: 20_000 },
});
