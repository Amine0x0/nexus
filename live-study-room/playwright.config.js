import { defineConfig, devices } from '@playwright/test';
import { loadEnv } from 'vite';

// Read VITE_* from .env / .env.local like `npm run dev` does, so the tests' own REST setup
// talks to the same backend as the page (a variable set in the shell still wins).
process.env = { ...loadEnv('development', process.cwd(), 'VITE_'), ...process.env };

// Two-user flows against the page (default :5180, or PAGE_ORIGIN), which talks to whatever backend VITE_API_URL names.
const page = process.env.PAGE_ORIGIN ?? 'http://localhost:5180';

export default defineConfig({
    testDir: 'tests/e2e',
    globalSetup: './tests/print-target.ts',
    workers: 1,
    timeout: 30000,
    expect: { timeout: 10000 },
    reporter: 'list',
    use: { baseURL: page, trace: 'retain-on-failure' },
    // wide enough that the roster is a column, not a closed drawer
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
    webServer: { command: `npx vite --strictPort --port ${new URL(page).port}`, url: page, reuseExistingServer: true },
});
