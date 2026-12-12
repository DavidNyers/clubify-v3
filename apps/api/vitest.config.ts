import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: 'file::memory:',
      JWT_SECRET: 'test-secret-key-for-clubify-vitest',
    },
  },
});
