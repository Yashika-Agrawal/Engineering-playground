import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import {
  SITE_ROOT,
  TARGET_NOTES_DIR,
  createFrontmatterSchema,
  loadDomains,
  validateNoteFile,
  validateTopicFile,
  walkRepoFiles,
} from './content-utils.mjs';

const TARGET_TOPICS_FILE = path.join(SITE_ROOT, 'src', 'content', 'topics.json');
const BASE_PATH = (process.env.BASE_PATH || '/').replace(/\/$/, '');

function rewriteRelativeNoteLinks(markdown, noteRelPath) {
  const noteDir = path.posix.dirname(noteRelPath.split(path.sep).join('/'));
  return markdown.replace(
    /(?<!!)\[([^\]]+)\]\(([^)\s]+?\.md(?:#[^)\s]*)?)\)/g,
    (match, label, target) => {
      if (/^(?:[a-z]+:|\/)/i.test(target)) return match;
      const [filePart, hashPart] = target.split('#');
      const resolved = path.posix.normalize(path.posix.join(noteDir, filePart));
      if (resolved.startsWith('..')) return match;
      const slug = resolved.replace(/\.md$/i, '');
      const hash = hashPart ? `#${hashPart}` : '';
      return `[${label}](${BASE_PATH}/notes/${slug}/${hash})`;
    }
  );
}

function stripLeadingH1(rawMarkdown) {
  const endIdx = rawMarkdown.indexOf('\n---', 3);
  if (endIdx === -1) return rawMarkdown;
  const fmEnd = endIdx + 4;
  const frontmatter = rawMarkdown.slice(0, fmEnd);
  const body = rawMarkdown.slice(fmEnd).replace(/^\s*#\s+[^\n]+\r?\n+/, '\n\n');
  return frontmatter + body;
}

export function syncContent({ quiet = false } = {}) {
  const domains = loadDomains();
  const schema = createFrontmatterSchema(Object.keys(domains));
  const { markdownFiles, topicFiles, assetFiles } = walkRepoFiles();

  fs.rmSync(TARGET_NOTES_DIR, { recursive: true, force: true });
  fs.mkdirSync(TARGET_NOTES_DIR, { recursive: true });

  const topicsData = {};
  for (const { fullPath, relPath } of topicFiles) {
    const parts = relPath.split(path.sep);
    if (parts.length !== 3) {
      console.warn(`[sync-content] WARN: Ignoring _topic.md outside <domain>/<topic>/: ${relPath}`);
      continue;
    }
    const validation = validateTopicFile(fullPath);
    if (!validation.ok) {
      console.warn(`[sync-content] WARN: Invalid ${relPath} (${validation.errors.join('; ')})`);
      continue;
    }
    const [domain, topic] = parts;
    topicsData[`${domain}/${topic}`] = {
      domain,
      topic,
      ...validation.data,
    };
  }

  fs.mkdirSync(path.dirname(TARGET_TOPICS_FILE), { recursive: true });
  fs.writeFileSync(TARGET_TOPICS_FILE, JSON.stringify(topicsData, null, 2), 'utf-8');

  let publishedCount = 0;
  let draftCount = 0;
  let skippedCount = 0;

  for (const { fullPath, relPath } of markdownFiles) {
    const parts = relPath.split(path.sep);
    if (parts.length !== 3) {
      console.warn(`[sync-content] WARN: Note outside <domain>/<topic>/<note>.md: ${relPath}`);
    }

    const validation = validateNoteFile(fullPath, schema);
    if (!validation.ok) {
      skippedCount++;
      console.warn(`[sync-content] WARN: Skipping ${relPath} (${validation.errors.join('; ')})`);
      continue;
    }

    if (validation.isDraft) {
      draftCount++;
      continue;
    }

    const dest = path.join(TARGET_NOTES_DIR, relPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const raw = fs.readFileSync(fullPath, 'utf-8');
    fs.writeFileSync(dest, rewriteRelativeNoteLinks(stripLeadingH1(raw), relPath), 'utf-8');
    publishedCount++;
  }

  for (const { fullPath, relPath } of assetFiles) {
    const dest = path.join(TARGET_NOTES_DIR, relPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(fullPath, dest);
  }

  if (!quiet) {
    console.log(
      `[sync-content] Synced ${publishedCount} published notes (${draftCount} drafts, ${skippedCount} skipped), ${Object.keys(topicsData).length} topics, and ${assetFiles.length} assets.`
    );
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  syncContent();
}
