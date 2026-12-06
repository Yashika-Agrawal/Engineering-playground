import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import {
  TARGET_NOTES_DIR,
  createFrontmatterSchema,
  loadDomains,
  validateNoteFile,
  walkRepoFiles,
} from './content-utils.mjs';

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
  const { markdownFiles, assetFiles } = walkRepoFiles();

  fs.rmSync(TARGET_NOTES_DIR, { recursive: true, force: true });
  fs.mkdirSync(TARGET_NOTES_DIR, { recursive: true });

  let publishedCount = 0;
  let draftCount = 0;
  let skippedCount = 0;

  for (const { fullPath, relPath } of markdownFiles) {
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
    fs.writeFileSync(dest, stripLeadingH1(raw), 'utf-8');
    publishedCount++;
  }

  for (const { fullPath, relPath } of assetFiles) {
    const dest = path.join(TARGET_NOTES_DIR, relPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(fullPath, dest);
  }

  if (!quiet) {
    console.log(
      `[sync-content] Synced ${publishedCount} published notes (${draftCount} drafts, ${skippedCount} skipped) and ${assetFiles.length} assets.`
    );
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  syncContent();
}
