import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/smoke',
  // Drawing on the CPU keeps several cores busy per page. More at once only makes them time out.
  workers: 2,
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 1280, height: 720 },
    // Draws WebGL on the CPU, so this runs on machines without a graphics card.
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
  },
});
