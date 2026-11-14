import { TARGET } from './env';

// Runs once before Vitest or Playwright starts: says which backend the tests talk to.
export default () => console.log(TARGET);
