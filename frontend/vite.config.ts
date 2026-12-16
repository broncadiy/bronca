/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  test: {
    // Unit tests only; the Playwright end-to-end tests in e2e/ run separately.
    include: ['src/**/*.test.ts'],
    // No frontend logic needs unit tests yet; the end-to-end tests cover the pages.
    passWithNoTests: true,
  },
});
