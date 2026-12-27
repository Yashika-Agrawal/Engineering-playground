import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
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
const contentWarnings = [];
const overBudgetNotes = [];
const allNoteRelPaths = new Set(markdownFiles.map((f) => f.relPath));

function countProseWords(body) {
  let text = body.replace(/^```[\s\S]*?^```/gm, '');
  text = text.replace(/^##\s+(?:Knowledge Check|Recall(?:\s+Questions)?|Check yourself)[\s\S]*?(?=^##\s+|\Z)/gim, '');
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length;
}

function checkContentWarnings(fullPath, relPath) {
  const parsed = matter(fs.readFileSync(fullPath, 'utf-8'));
  const data = parsed.data;
  const body = parsed.content;
  const isPublished = data.status === 'published';
  if (isPublished && !data.kind) {
    contentWarnings.push(`${relPath}: published note is missing "kind"`);
  }
  if (isPublished && data.kind === 'concept' && !data.why) {
    contentWarnings.push(`${relPath}: published concept note is missing "why"`);
  }
  if (typeof data.shortTitle === 'string' && data.shortTitle.length > 40) {
    contentWarnings.push(`${relPath}: shortTitle exceeds 40 characters (${data.shortTitle.length})`);
  }
  if (data.kind === 'stack') {
    if (!data.concept) {
      contentWarnings.push(`${relPath}: stack note is missing "concept"`);
    } else {
      const resolvedRel = path.normalize(path.join(path.dirname(relPath), data.concept));
      const directRel = path.normalize(data.concept);
      if (!allNoteRelPaths.has(resolvedRel) && !allNoteRelPaths.has(directRel)) {
        contentWarnings.push(`${relPath}: concept "${data.concept}" points to a missing note`);
      }
    }
  }
  if (data.kind === 'concept' || data.kind === 'stack') {
    const words = countProseWords(body);
    const budget = data.kind === 'concept' ? 350 : 200;
    if (words > budget) {
      contentWarnings.push(`${relPath}: ${data.kind} note is over budget (${words} words > ${budget})`);
      overBudgetNotes.push({ relPath, words, budget });
    }
  }
  if (data.kind === 'concept') {
    const firstH2 = body.search(/^##\s+/m);
    const intro = firstH2 === -1 ? body : body.slice(0, firstH2);
    const hasVisual = /!\[[^\]]*\]\([^)]+\)|<img\b|```mermaid\b/i.test(intro);
    if (!hasVisual) {
      contentWarnings.push(`${relPath}: concept note has no image or Mermaid block before its first ## heading`);
    }
    const fenceMatches = body.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm);
    for (const match of fenceMatches) {
      const lineCount = match[1] === '' ? 0 : match[1].replace(/\n$/, '').split('\n').length;
      if (lineCount > 10) {
        contentWarnings.push(`${relPath}: concept note has a code block over 10 lines (${lineCount} lines)`);
        break;
      }
    }
  }
}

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
const publishedSlugs = new Set();
const validNotes = [];

for (const { fullPath, relPath } of markdownFiles) {
  const parts = relPath.split(path.sep);
  const baseName = path.basename(relPath, '.md');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(baseName)) {
    structureWarnings.push(`${relPath}: note filename should be lowercase-kebab-case`);
  }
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
  } else {
    if (res.data.status === 'published') {
      const slug = relPath.replace(/\.md$/i, '').split(path.sep).join('/');
      publishedSlugs.add(slug);
    }
    validNotes.push({ relPath, data: res.data });
    checkContentWarnings(fullPath, relPath, res.data);
  }
}

for (const { relPath, data } of validNotes) {
  if (!data.related || data.related.length === 0) continue;
  const badRelated = [];
  for (const ref of data.related) {
    const cleanRef = ref.replace(/\.md$/i, '').replace(/^\/+/, '');
    if (!publishedSlugs.has(cleanRef)) {
      badRelated.push(`related "${ref}" does not exist or is not published`);
    }
  }
  if (badRelated.length > 0) {
    failures.push({ relPath, errors: badRelated });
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

for (const w of contentWarnings) {
  console.warn(`WARN (content) ${w}`);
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
  `Frontmatter check passed (${markdownFiles.length} notes, ${topicFiles.length} topics checked, ${draftWarnings.length} draft warning(s), ${structureWarnings.length} structure warning(s), ${contentWarnings.length} content warning(s)).`
);

if (overBudgetNotes.length > 0) {
  overBudgetNotes.sort((a, b) => b.words - a.words);
  console.log('\nOver-budget notes (largest first):');
  console.log('| File | Words | Budget |');
  console.log('| --- | ---: | ---: |');
  for (const n of overBudgetNotes) {
    console.log(`| ${n.relPath} | ${n.words} | ${n.budget} |`);
  }
}
