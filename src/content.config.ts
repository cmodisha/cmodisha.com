import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articleSchema = z.object({
  title: z.string(),
  summary: z.string().max(280),
  category: z.enum([
    'welfare-schemes',
    'cyber-safety',
    'health-alerts',
    'citizen-services',
    'disaster-prep',
    'culture-heritage',
    'education',
  ]),
  lang: z.enum(['en', 'or']),
  translationSlug: z.string(),
  updatedDate: z.coerce.date(),
  keyTakeaways: z.array(z.string()).min(2).max(4),
  helpline: z
    .object({
      label: z.string(),
      number: z.string(),
      officialUrl: z.string().url().optional(),
    })
    .optional(),
  faqs: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    )
    .optional(),
});

export const collections = {
  en: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/en' }),
    schema: articleSchema,
  }),
  or: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/or' }),
    schema: articleSchema,
  }),
};
