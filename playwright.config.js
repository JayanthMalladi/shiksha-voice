// @ts-check
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  testMatch: /e2e\.spec\.mjs$/,
  timeout: 60000,
  use: {
    headless: true,
    // channel: 'chrome',  // uncomment if chromium can't be installed
  },
  webServer: {
    command: 'npx serve . -l 8099',
    url: 'http://localhost:8099',
    reuseExistingServer: true,
    timeout: 30000,
  },
  reporter: [['list'], ['html', { open: false }]],
});
