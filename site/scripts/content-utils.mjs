import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { z } from 'zod';

export const SITE_ROOT = path.resolve(import.meta.dirname, '..');
export const REPO_ROOT = path.resolve(SITE_ROOT, '..');
export const TARGET_NOTES_DIR = path.join(SITE_ROOT, 'src', 'content', 'notes');

const EXCLUDED_DIRS = new Set([
  '.git',
  '.github',
  '.vscode',
  '.astro',
  'node_modules',
  'site',
  'dist',
]);

const EXCLUDED_FILES_LOWER = new Set([
  'readme.md',
  'backlog.md',
  '_template.md',
  'site-build-prompt.md',
  'agents.md',
  'prompt.md',
]);

const ASSET_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
]);

export function loadDomains() {
  const domainsPath = path.join(SITE_ROOT, 'src', 'data', 'domains.json');
  return JSON.parse(fs.readFileSync(domainsPath, 'utf-8'));
}

export function createFrontmatterSchema(domainKeys) {
  return z.object({
    title: z.string().trim().min(1, 'title is required'),
    summary: z.string().trim().min(1, 'summary is required'),
    domain: z
      .string()
      .trim()
      .refine((val) => domainKeys.includes(val), {
        message: `domain must be one of: ${domainKeys.join(', ')}`,
      }),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    tags: z.array(z.string()).default([]),
    order: z.number().finite().optional(),
    status: z.enum(['published', 'draft']),
    area: z.enum(['frontend', 'backend', 'data', 'deploy']).optional(),
    problems: z.array(z.string().trim().min(1)).optional(),
    related: z.array(z.string().trim().min(1)).optional(),
    paths: z
      .array(
        z.object({
          name: z.string().trim().min(1),
          step: z.number().int().positive(),
        })
      )
      .optional(),
    quiz: z
      .object({
        question: z.string().trim().min(1),
        options: z.array(z.string().trim().min(1)).min(2),
        answer: z.number().int().nonnegative(),
      })
      .refine((q) => q.answer < q.options.length, {
        message: 'quiz.answer index must be within quiz.options',
      })
      .optional(),
  });
}

export const topicFrontmatterSchema = z.object({
  title: z.string().trim().min(1, 'title is required'),
  summary: z.string().trim().min(1, 'summary is required'),
  order: z.number().finite('order must be a number'),
});

export function walkRepoFiles(dir = REPO_ROOT, base = REPO_ROOT) {
  const markdownFiles = [];
  const topicFiles = [];
  const assetFiles = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.well-known') {
      continue;
    }
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      const nested = walkRepoFiles(path.join(dir, entry.name), base);
      markdownFiles.push(...nested.markdownFiles);
      topicFiles.push(...nested.topicFiles);
      assetFiles.push(...nested.assetFiles);
      continue;
    }

    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(base, fullPath);
    const lowerName = entry.name.toLowerCase();

    if (lowerName === '_topic.md') {
      topicFiles.push({ fullPath, relPath });
    } else if (lowerName.endsWith('.md')) {
      if (EXCLUDED_FILES_LOWER.has(lowerName)) continue;
      markdownFiles.push({ fullPath, relPath });
    } else if (ASSET_EXTENSIONS.has(path.extname(lowerName))) {
      assetFiles.push({ fullPath, relPath });
    }
  }

  return { markdownFiles, topicFiles, assetFiles };
}

export function validateNoteFile(fullPath, schema) {
  const raw = fs.readFileSync(fullPath, 'utf-8');
  if (!raw.startsWith('---')) {
    return { ok: false, isDraft: false, errors: ['Missing YAML frontmatter block'] };
  }

  let parsed;
  try {
    parsed = matter(raw);
  } catch (err) {
    return {
      ok: false,
      isDraft: false,
      errors: [`Invalid YAML frontmatter: ${err.message}`],
    };
  }

  const isDraft = parsed.data?.status === 'draft';
  const result = schema.safeParse(parsed.data);
  if (!result.success) {
    const errors = result.error.issues.map(
      (issue) => `${issue.path.join('.') || 'frontmatter'}: ${issue.message}`
    );
    return { ok: false, isDraft, errors };
  }

  return { ok: true, isDraft, data: result.data };
}

export function validateTopicFile(fullPath) {
  const raw = fs.readFileSync(fullPath, 'utf-8');
  if (!raw.startsWith('---')) {
    return { ok: false, errors: ['Missing YAML frontmatter block'] };
  }

  let parsed;
  try {
    parsed = matter(raw);
  } catch (err) {
    return { ok: false, errors: [`Invalid YAML frontmatter: ${err.message}`] };
  }

  const result = topicFrontmatterSchema.safeParse(parsed.data);
  if (!result.success) {
    const errors = result.error.issues.map(
      (issue) => `${issue.path.join('.') || 'frontmatter'}: ${issue.message}`
    );
    return { ok: false, errors };
  }

  return { ok: true, data: result.data };
}
