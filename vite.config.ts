import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

export default defineConfig({
  base: '/sticky-table-example/',
  plugins: [solid()],
  build: {
    target: 'esnext',
  },
});
