import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

// GitHub Pages serves the site from https://<user>.github.io/<repo>/, so
// production builds need the repository path as base. The dev server keeps
// '/' so `npm run dev` keeps working locally. The app already reads
// import.meta.env.BASE_URL for its data fetches.
const repositoryBase = '/sticky-table-example/';

export default defineConfig(({ command }) => ({
  plugins: [solid()],
  base: command === 'build' ? repositoryBase : '/',
  build: {
    target: 'esnext',
  },
}));
