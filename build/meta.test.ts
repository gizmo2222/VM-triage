import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pageMeta } from '../content/copy/meta';
import { CSP } from './csp';
import { DEFAULT_ORIGIN, OG_IMAGE, OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, metaPlugin, metaTags, pageUrl } from './meta';

import { JARGON } from '../content/__tests__/jargon';

function tag(tags: ReturnType<typeof metaTags>, key: string): string | undefined {
  const t = tags.find((d) => d.attrs?.property === key || d.attrs?.name === key);
  return t?.attrs?.content as string | undefined;
}

describe('pageUrl', () => {
  it('joins origin and base into an absolute URL ending in /', () => {
    expect(pageUrl('https://flintscope.com', '/game/')).toBe('https://flintscope.com/game/');
    expect(pageUrl('https://flintscope.com/', 'game')).toBe('https://flintscope.com/game/');
    expect(pageUrl('https://flintscope.com', '/')).toBe('https://flintscope.com/');
  });
});

describe('metaTags', () => {
  const tags = metaTags(DEFAULT_ORIGIN, '/game/');

  it('points the card picture at an absolute URL under the base path', () => {
    expect(tag(tags, 'og:url')).toBe('https://flintscope.com/game/');
    expect(tag(tags, 'og:image')).toBe(`https://flintscope.com/game/${OG_IMAGE}`);
    expect(tag(tags, 'twitter:image')).toBe(tag(tags, 'og:image'));
    expect(tag(tags, 'twitter:card')).toBe('summary_large_image');
  });

  it('carries the four tags LinkedIn reads, plus the size and alt text', () => {
    for (const key of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'description']) {
      expect(tag(tags, key), key).toBeTruthy();
    }
    expect(tag(tags, 'og:image:width')).toBe(String(OG_IMAGE_WIDTH));
    expect(tag(tags, 'og:image:height')).toBe(String(OG_IMAGE_HEIGHT));
  });

  it('uses only copy from content/, with no jargon', () => {
    expect(tag(tags, 'og:title')).toBe(pageMeta.title);
    for (const text of Object.values(pageMeta)) {
      expect(text).not.toMatch(JARGON);
      expect(text).not.toMatch(/\bexploitability\b/i);
    }
  });

  it('adds tags to the small-business page only', () => {
    const plugin = metaPlugin('https://example.test');
    (plugin.configResolved as (c: { base: string }) => void)({ base: '/game/' });
    const hook = plugin.transformIndexHtml as (html: string, ctx: { path: string }) => typeof tags;
    expect(tag(hook('', { path: '/index.html' }), 'og:image')).toBe(`https://example.test/game/${OG_IMAGE}`);
    expect(hook('', { path: '/pro/index.html' })).toEqual([]);
  });
});

describe('the card picture', () => {
  const png = readFileSync(resolve(import.meta.dirname, '../public', OG_IMAGE));

  it('is a 1200x630 PNG', () => {
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(OG_IMAGE_WIDTH);
    expect(png.readUInt32BE(20)).toBe(OG_IMAGE_HEIGHT);
  });

  it('stays small enough for crawlers', () => {
    expect(png.length).toBeLessThan(300_000);
  });

  it('needs no CSP change: the page never loads it', () => {
    expect(CSP).toContain("connect-src 'none'");
  });
});
