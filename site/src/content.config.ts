import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    domain: z.string(),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    tags: z.array(z.string()).default([]),
    order: z.number().optional(),
    status: z.enum(['published', 'draft']),
    kind: z.enum(['concept', 'stack']).optional(),
    why: z.string().optional(),
    concept: z.string().optional(),
    shortTitle: z.string().optional(),
    nextQuestion: z.string().optional(),
    area: z.enum(['frontend', 'backend', 'data', 'deploy']).optional(),
    problems: z.array(z.string()).optional(),
    related: z.array(z.string()).optional(),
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
