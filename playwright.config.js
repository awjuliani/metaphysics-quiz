const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
    testDir: 'tests',
    testMatch: '**/*.spec.js',
    workers: 2,
    use: {
        baseURL: 'http://127.0.0.1:8765',
        channel: process.platform === 'darwin' ? 'chrome' : undefined,
        serviceWorkers: 'block'
    },
    webServer: {
        command: 'npm run dev',
        url: 'http://127.0.0.1:8765',
        reuseExistingServer: false
    }
});
