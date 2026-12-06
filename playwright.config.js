import { defineConfig } from '@playwright/test';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ||
  'postgresql://postgres:Abcd1234@localhost:5432/donornexa_test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  globalSetup: './server/tests/globalSetup.js',
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
    launchOptions: {
      executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    }
  },
  webServer: [
    {
      command: 'node src/server.js',
      cwd: './server',
      port: 5000,
      reuseExistingServer: false,
      env: {
        NODE_ENV: 'test',
        PORT: '5000',
        DATABASE_URL: TEST_DB_URL,
        SESSION_SECRET: 'e2e_test_session_secret_key_minimum_32_chars',
        CLIENT_URL: 'http://localhost:5173',
        RATE_LIMIT_MAX: '500'
      }
    },
    {
      command: 'node ../node_modules/vite/bin/vite.js preview --port 5173 --strictPort --host 127.0.0.1',
      cwd: './client',
      port: 5173,
      reuseExistingServer: false
    }
  ]
});
