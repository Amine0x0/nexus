import { defineConfig } from 'vitest/config';

// Two projects: `unit` checks what our modules send (no server), `contract` checks a live backend.
export default defineConfig({
    test: {
        projects: [
            {
                test: {
                    name: 'unit',
                    environment: 'jsdom',
                    include: ['tests/unit/**/*.test.ts'],
                },
            },
            {
                test: {
                    name: 'contract',
                    environment: 'node',
                    include: ['tests/contract/**/*.test.ts'],
                    globalSetup: ['tests/print-target.ts'],
                    // One shared server and live events: files run one after another.
                    fileParallelism: false,
                    // Live events can take a moment to arrive; the cap test makes 20 joins.
                    testTimeout: 20000,
                    hookTimeout: 20000,
                },
            },
        ],
    },
});
