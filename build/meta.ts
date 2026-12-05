import type { HtmlTagDescriptor, Plugin } from 'vite';
import { pageMeta } from '../content/copy/meta.ts';

/** Where the FlintScope site serves the game. Override with SITE_ORIGIN. */
export const DEFAULT_ORIGIN = 'https://flintscope.com';

/** The card picture, in public/ so Vite copies it to the root of dist/. */
export const OG_IMAGE = 'og.png';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

/** Joins an origin and a Vite base path into the page's absolute URL, ending in "/". */
export function pageUrl(origin: string, base: string): string {
  const o = origin.replace(/\/+$/, '');
  const b = `/${base.replace(/^\/+|\/+$/g, '')}/`.replace(/\/+/g, '/');
  return `${o}${b}`;
}

const meta = (attr: 'name' | 'property', key: string, content: string): HtmlTagDescriptor => ({
  tag: 'meta',
  attrs: { [attr]: key, content },
  injectTo: 'head',
});

/** Description, Open Graph and Twitter card tags. URLs are absolute, as crawlers need. */
export function metaTags(origin: string, base: string): HtmlTagDescriptor[] {
  const url = pageUrl(origin, base);
  const image = `${url}${OG_IMAGE}`;
  return [
    meta('name', 'description', pageMeta.description),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', pageMeta.siteName),
    meta('property', 'og:title', pageMeta.title),
    meta('property', 'og:description', pageMeta.cardDescription),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', String(OG_IMAGE_WIDTH)),
    meta('property', 'og:image:height', String(OG_IMAGE_HEIGHT)),
    meta('property', 'og:image:alt', pageMeta.imageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', pageMeta.title),
    meta('name', 'twitter:description', pageMeta.cardDescription),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', pageMeta.imageAlt),
  ];
}

/**
 * Adds the tags to the small-business page only (the parked pro page keeps
 * its own head). Static tags, so the CSP needs no change.
 */
export function metaPlugin(origin = process.env.SITE_ORIGIN ?? DEFAULT_ORIGIN): Plugin {
  let base = '/';
  return {
    name: 'triage-game-meta',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: (_html, ctx) => (ctx.path === '/index.html' ? metaTags(origin, base) : []),
  };
}
