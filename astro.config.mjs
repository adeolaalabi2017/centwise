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
      // Pages build to directory format (served at /path/ on Cloudflare Pages,
      // with a 308 from /path), so the sitemap must list the slash URLs that
      // return 200 directly — slash-less URLs only cause 'Page with redirect'.
      serialize(item) {
        if (!item.url.endsWith('/')) item.url = `${item.url}/`;
        return item;
      },
    }),
  ],
  build: {
    format: 'directory',
  },
});
