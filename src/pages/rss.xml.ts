import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../config/site';
import {
  getPostHref,
  getPostSummary,
  getPostTimestamp,
  getSortedCollections,
} from '../lib/content';

export async function GET(context: APIContext) {
  const { enPosts, orPosts } = await getSortedCollections();

  const combined = [
    ...enPosts.map((post) => ({ lang: 'en' as const, post })),
    ...orPosts.map((post) => ({ lang: 'or' as const, post })),
  ].sort((a, b) => getPostTimestamp(b.post) - getPostTimestamp(a.post));

  return rss({
    title: SITE.rssTitle,
    description: SITE.description,
    site: context.site ?? SITE.url,
    customData: '<language>en-in</language>',
    items: combined.map(({ lang, post }) => ({
      title: post.data.title,
      description: getPostSummary(post),
      pubDate: new Date(getPostTimestamp(post) || Date.now()),
      link: getPostHref(lang, post),
      categories: [post.data.category, lang === 'or' ? 'Odia' : 'English'],
      customData: `<dc:language xmlns:dc="http://purl.org/dc/elements/1.1/">${lang === 'or' ? 'or-IN' : 'en-IN'}</dc:language>`,
    })),
  });
}
