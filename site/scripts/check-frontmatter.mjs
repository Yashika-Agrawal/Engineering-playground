import path from 'node:path';
import {
  createFrontmatterSchema,
  loadDomains,
  validateNoteFile,
  validateTopicFile,
  walkRepoFiles,
} from './content-utils.mjs';

const domains = loadDomains();
const schema = createFrontmatterSchema(Object.keys(domains));
const { markdownFiles, topicFiles } = walkRepoFiles();

const failures = [];
const draftWarnings = [];
const structureWarnings = [];

const topicMap = new Map();
for (const { fullPath, relPath } of topicFiles) {
  const parts = relPath.split(path.sep);
  if (parts.length !== 3) {
    structureWarnings.push(`${relPath}: _topic.md should live at <domain>/<topic>/_topic.md`);
    continue;
  }
  const topicDir = path.join(parts[0], parts[1]);
  const res = validateTopicFile(fullPath);
  if (!res.ok) {
    failures.push({ relPath, errors: res.errors });
  } else {
    topicMap.set(topicDir, res.data);
  }
}

const seenTopicDirs = new Set();

for (const { fullPath, relPath } of markdownFiles) {
  const parts = relPath.split(path.sep);
  if (parts.length !== 3) {
    structureWarnings.push(`${relPath}: note is outside <domain>/<topic>/<note>.md`);
  } else {
    seenTopicDirs.add(path.join(parts[0], parts[1]));
  }

  const res = validateNoteFile(fullPath, schema);
  if (!res.ok) {
    if (res.isDraft) {
      draftWarnings.push({ relPath, errors: res.errors });
    } else {
      failures.push({ relPath, errors: res.errors });
    }
  }
}

for (const topicDir of seenTopicDirs) {
  if (!topicMap.has(topicDir)) {
    failures.push({
      relPath: path.join(topicDir, '_topic.md'),
      errors: ['Missing _topic.md in topic folder'],
    });
  }
}

for (const w of draftWarnings) {
  console.warn(`WARN (draft) ${w.relPath}: ${w.errors.join('; ')}`);
}

for (const w of structureWarnings) {
  console.warn(`WARN (structure) ${w}`);
}

if (failures.length > 0) {
  console.error(`\nFrontmatter check failed for ${failures.length} file(s):\n`);
  for (const f of failures) {
    console.error(`- ${f.relPath}`);
    for (const err of f.errors) {
      console.error(`    • ${err}`);
    }
  }
  process.exit(1);
}

console.log(
  `Frontmatter check passed (${markdownFiles.length} notes, ${topicFiles.length} topics checked, ${draftWarnings.length} draft warning(s), ${structureWarnings.length} structure warning(s)).`
);
