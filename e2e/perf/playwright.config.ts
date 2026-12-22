import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'
import suiteConfig from '../playwright.config.js'
import { APP_BASE_URL } from '../steps/catalog-api.js'

const SUITE_DIR = fileURLToPath(new URL('..', import.meta.url))

// The measurement of the navigation runs apart from the suite and the CI, as its numbers depend on the
// machine; it starts the same three servers as the suite.
export default defineConfig({
  testDir: '.',
  testMatch: /navigation\.perf\.ts$/,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  timeout: 600_000,
  use: { ...devices['Pixel 7'], baseURL: APP_BASE_URL },
  // The servers run from the folder of the suite, as their commands use relative paths.
  webServer: [suiteConfig.webServer ?? []].flat().map((server) => ({ ...server, cwd: SUITE_DIR })),
})
