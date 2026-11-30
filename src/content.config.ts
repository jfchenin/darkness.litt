import { glob } from 'astro/loaders'
import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { allLocales, themeConfig } from '@/config'
import { abbrlinkPattern, defaultAuthor } from '../shared/literary-fields'

const contentSchema = z.object({
  title: z.string(),
  author: z.string().optional().default(defaultAuthor),
  published: z.date(),
  description: z.string().optional().default(''),
  updated: z.preprocess(
    val => (val === '' || val === null ? undefined : val),
    z.date().optional(),
  ),
  tags: z.array(z.string()).optional().default([]),
  draft: z.boolean().optional().default(false),
  pin: z.number().int().min(0).max(99).optional().default(0),
  toc: z.boolean().optional().default(themeConfig.global.toc),
  lang: z.enum(['', ...allLocales]).optional().default(''),
  abbrlink: z.string().optional().default('').refine(
    abbrlink => !abbrlink || abbrlinkPattern.test(abbrlink),
    { message: 'Abbrlink ne peut contenir que des lettres minuscules, des chiffres et des traits d\'union.' },
  ),
  // Keystatic slugField `filename` may write this on save; ignored by the site (URL = abbrlink || id).
  filename: z.string().optional(),
})

const darkness = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx,mdoc}', base: './src/content/darkness' }),
  schema: contentSchema,
})

const emileMoselly = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx,mdoc}', base: './src/content/emileMoselly' }),
  schema: contentSchema,
})

const about = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/about' }),
  schema: z.object({ lang: z.enum(['', ...allLocales]).optional().default('') }),
})

const blogroll = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blogroll' }),
  schema: z.object({ lang: z.enum(['', ...allLocales]).optional().default('') }),
})

const legalNotices = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/legalNotices' }),
  schema: z.object({ lang: z.enum(['', ...allLocales]).optional().default('') }),
})

const privacyPolicy = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/privacyPolicy' }),
  schema: z.object({ lang: z.enum(['', ...allLocales]).optional().default('') }),
})

export const collections = { darkness, emileMoselly, about, blogroll, legalNotices, privacyPolicy }
