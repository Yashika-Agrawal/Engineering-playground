import {
  createFrontmatterSchema,
  loadDomains,
  validateNoteFile,
  walkRepoFiles,
} from './content-utils.mjs';

const domains = loadDomains();
const schema = createFrontmatterSchema(Object.keys(domains));
const { markdownFiles } = walkRepoFiles();

const failures = [];
const draftWarnings = [];

for (const { fullPath, relPath } of markdownFiles) {
  const res = validateNoteFile(fullPath, schema);
  if (!res.ok) {
    if (res.isDraft) {
      draftWarnings.push({ relPath, errors: res.errors });
    } else {
      failures.push({ relPath, errors: res.errors });
    }
  }
}

for (const w of draftWarnings) {
  console.warn(`WARN (draft) ${w.relPath}: ${w.errors.join('; ')}`);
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
  `Frontmatter check passed (${markdownFiles.length} notes checked, ${draftWarnings.length} draft warning(s)).`
);
