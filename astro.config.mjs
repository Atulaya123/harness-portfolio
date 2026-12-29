import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://atulaya123.github.io',
  base: process.env.PUBLIC_BASE_PATH || '/',
});
