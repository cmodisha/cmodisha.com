import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORY_LABELS } from '../config/site';

export type AnyPost = CollectionEntry<'en'> | CollectionEntry<'or'>;

export function getPostTimestamp(post: AnyPost): number {
  const data = post.data as Record<string, unknown>;
  const rawDate = data.updatedDate ?? data.pubDate;
  if (!rawDate) return 0;
  const ts = new Date(rawDate as string | Date).getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

export function sortPostsNewestFirst<T extends AnyPost>(posts: T[]): T[] {
  return [...posts].sort((a, b) => getPostTimestamp(b) - getPostTimestamp(a));
}

export async function getSortedCollections() {
  let enPosts: CollectionEntry<'en'>[] = [];
  let orPosts: CollectionEntry<'or'>[] = [];
  try {
    enPosts = sortPostsNewestFirst(await getCollection('en'));
  } catch {
    enPosts = [];
  }
  try {
    orPosts = sortPostsNewestFirst(await getCollection('or'));
  } catch {
    orPosts = [];
  }
  return { enPosts, orPosts };
}

export function getPostSlug(entry: AnyPost): string {
  const raw = (entry as { slug?: string; id: string }).slug || entry.id || '';
  return raw.replace(/\.mdx?$/, '').replace(/^\/+|\/+$/g, '');
}

export function getPostHref(lang: 'en' | 'or', entry: AnyPost): string {
  return `/${lang}/${getPostSlug(entry)}/`;
}

export function getPostSummary(entry: AnyPost): string {
  const data = entry.data as Record<string, unknown>;
  return String(data.summary || data.description || '');
}

export function getReadingMinutes(entry: AnyPost): number {
  const body = typeof entry.body === 'string' ? entry.body : '';
  const cleaned = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`>\[\]()-]/g, ' ')
    .trim();
  if (!cleaned) return 1;
  const words = cleaned.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

export function formatPostDate(date: Date | string | number, lang: 'en' | 'or'): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(lang === 'or' ? 'or-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCategory(slug: string | undefined, lang: 'en' | 'or'): string {
  if (!slug) return '';
  const mapped = CATEGORY_LABELS[slug];
  if (mapped) return mapped[lang];
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
