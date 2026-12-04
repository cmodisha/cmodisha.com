import type { APIRoute } from 'astro';
import { SITE } from '../config/site';
import {
  getPostHref,
  getPostSlug,
  getPostSummary,
  getPostTimestamp,
  getSortedCollections,
} from '../lib/content';

export interface ArticleManifestItem {
  slug: string;
  title: string;
  description: string;
  category: string;
  lang: 'en' | 'or';
  pubDate: string;
  url: string;
  path: string;
  translationSlug?: string;
}

export const GET: APIRoute = async () => {
  const { enPosts, orPosts } = await getSortedCollections();

  const enSlugSet = new Set(enPosts.map((p) => getPostSlug(p)));
  const orSlugSet = new Set(orPosts.map((p) => getPostSlug(p)));

  const buildItems = (
    posts: typeof enPosts | typeof orPosts,
    lang: 'en' | 'or',
    otherSlugSet: Set<string>
  ): ArticleManifestItem[] =>
    posts.map((post) => {
      const slug = getPostSlug(post);
      const tSlug = (post.data.translationSlug || '').replace(/^\/+|\/+$/g, '');
      const hasTranslation = Boolean(tSlug && otherSlugSet.has(tSlug));
      const ts = getPostTimestamp(post);
      const pubDate = ts ? new Date(ts).toISOString().slice(0, 10) : '';
      const relUrl = getPostHref(lang, post);

      const item: ArticleManifestItem = {
        slug,
        title: post.data.title,
        description: getPostSummary(post),
        category: post.data.category,
        lang,
        pubDate,
        url: new URL(relUrl, SITE.url).toString(),
        path: `src/content/${lang}/${slug}.md`,
      };
      if (hasTranslation) {
        item.translationSlug = tSlug;
      }
      return item;
    });

  const articles: ArticleManifestItem[] = [
    ...buildItems(enPosts, 'en', orSlugSet),
    ...buildItems(orPosts, 'or', enSlugSet),
  ].sort((a, b) => (b.pubDate || '').localeCompare(a.pubDate || ''));

  return new Response(
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        count: articles.length,
        articles,
      },
      null,
      2
    ),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    }
  );
};
