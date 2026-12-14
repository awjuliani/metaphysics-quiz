const { defineConfig } = require('@playwright/test');

// Keep the normal development preview open during tests.
const baseURL = 'http://127.0.0.1:8766';

module.exports = defineConfig({
    testDir: 'tests',
    testMatch: '**/*.spec.js',
    workers: 2,
    use: {
        baseURL,
        // The pinned headless shell avoids desktop updater delays on macOS.
        channel: process.env.QUIZ_BROWSER_CHANNEL || undefined,
        serviceWorkers: 'block'
    },
    webServer: {
        command: 'node scripts/build.js --serve --test',
        url: baseURL,
        reuseExistingServer: false
    }
});
