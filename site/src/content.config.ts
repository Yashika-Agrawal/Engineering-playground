import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    domain: z.string(),
    topic: z.string().optional(),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    tags: z.array(z.string()).default([]),
    order: z.number().optional(),
    status: z.enum(['published', 'draft']),
    paths: z
      .array(
        z.object({
          name: z.string(),
          step: z.number(),
        })
      )
      .optional(),
    quiz: z
      .object({
        question: z.string(),
        options: z.array(z.string()),
        answer: z.number(),
      })
      .optional(),
  }),
});

export const collections = { notes };
