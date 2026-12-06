import { defineConfig } from 'astro/config';

const siteUrl = process.env.SITE_URL || 'https://yashika-agrawal.github.io';
const basePath = process.env.BASE_PATH || '/';

export default defineConfig({
  site: siteUrl,
  base: basePath,
  output: 'static',
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
