import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  output: 'static',
  site: 'https://centwise.cc',
  trailingSlash: 'never',
  integrations: [
    preact(),
    sitemap({
      filter: (page) => !/\/embed\/.+/.test(page),
    }),
  ],
  build: {
    format: 'directory',
  },
});
