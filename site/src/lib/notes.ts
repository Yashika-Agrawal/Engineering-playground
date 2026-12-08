import { getCollection, type CollectionEntry } from 'astro:content';
import domainsData from '../data/domains.json';
import pathsData from '../data/paths.json';
import topicsData from '../content/topics.json';

export type NoteEntry = CollectionEntry<'notes'>;

export interface DomainInfo {
  key: string;
  name: string;
  description: string;
  icon: string;
  order: number;
}

export interface TopicMeta {
  domain: string;
  topic: string;
  title: string;
  summary: string;
  order: number;
}

export interface PathStepItem {
  step: number;
  title: string;
  shortTitle?: string;
  slug?: string;
  readTimeMinutes?: number;
  comingSoon: boolean;
}

export interface PathChapter {
  title: string;
  steps: number[];
}

export interface PathInfo {
  name: string;
  title: string;
  description: string;
  chapters?: PathChapter[];
  steps: PathStepItem[];
  publishedCount: number;
  totalCount: number;
}

export interface EnrichedNote {
  entry: NoteEntry;
  slug: string;
  topicKey: string;
  url: string;
  readTimeMinutes: number;
  hasDiagram: boolean;
  inShort: string | null;
}

const domainsMap = domainsData as Record<
  string,
  { name: string; description: string; icon: string; order: number }
>;

const topicsMap = topicsData as Record<string, TopicMeta>;

const rawPaths = pathsData as Array<{
  name: string;
  title: string;
  description: string;
  chapters?: PathChapter[];
  planned?: Array<{ step: number; title: string }>;
}>;

export function computeReadTime(markdown: string): number {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_~\-|]/g, ' ');
  const words = plain.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function extractNoteParts(body: string): {
  inShort: string | null;
  hasDiagram: boolean;
} {
  let text = body.trim();
  const hasDiagram = /!\[[^\]]*\]\([^)]+\)|```mermaid\b/i.test(text);
  text = text.replace(/^#\s+[^\n]+\n+/, '');

  let inShort: string | null = null;
  const inShortMatch = text.match(
    /^(?:>\s*\*{0,2}In short:?\*{0,2}\s*(.+)(?:\n>\s*(.+))*)/i
  );
  if (inShortMatch) {
    const blockLines = inShortMatch[0]
      .split('\n')
      .map((line) => line.replace(/^>\s*/, '').replace(/^\*{0,2}In short:?\*{0,2}\s*/i, '').trim())
      .filter(Boolean);
    inShort = blockLines.join(' ');
  }

  return { inShort, hasDiagram };
}

export function noteUrl(slug: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/notes/${slug}/`;
}

export function domainUrl(domainKey: string): string {
  return withBase(`/domains/${domainKey}/`);
}

export function topicUrl(domainKey: string, topicKey: string): string {
  return withBase(`/domains/${domainKey}/${topicKey}/`);
}

export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

function deriveTopicKey(id: string): string {
  const parts = id.split('/');
  return parts.length >= 3 ? parts[1] : 'fundamentals';
}

function formatFallbackTitle(slug: string): string {
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function displayTitle(note: EnrichedNote): string {
  return note.entry.data.shortTitle ?? note.entry.data.title;
}

export function resolveConceptNote(note: EnrichedNote, allNotes: EnrichedNote[]): EnrichedNote | null {
  const conceptRef = note.entry.data.concept;
  if (!conceptRef) return null;
  const cleanRef = conceptRef.replace(/\.md$/i, '').replace(/^\.\//, '');
  const parts = note.slug.split('/');
  const parentDir = parts.slice(0, -1).join('/');
  const resolved = parentDir ? `${parentDir}/${cleanRef}` : cleanRef;
  return (
    allNotes.find((n) => n.slug === cleanRef || n.slug === resolved || `${n.slug}.md` === conceptRef) ??
    null
  );
}

export function getStackNotesForConcept(conceptNote: EnrichedNote, allNotes: EnrichedNote[]): EnrichedNote[] {
  return allNotes.filter(
    (n) => n.entry.data.kind === 'stack' && resolveConceptNote(n, allNotes)?.slug === conceptNote.slug
  );
}

export async function getPublishedNotes(): Promise<EnrichedNote[]> {
  const entries = await getCollection('notes', ({ data }) => data.status === 'published');
  return entries.map((entry) => {
    const rawBody = entry.body ?? '';
    const { inShort, hasDiagram } = extractNoteParts(rawBody);
    return {
      entry,
      slug: entry.id,
      topicKey: deriveTopicKey(entry.id),
      url: noteUrl(entry.id),
      readTimeMinutes: computeReadTime(rawBody),
      hasDiagram,
      inShort: entry.data.why ?? inShort,
    };
  });
}

export function sortNotes(notes: EnrichedNote[]): EnrichedNote[] {
  return [...notes].sort((a, b) => {
    const orderA = a.entry.data.order ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.entry.data.order ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return a.entry.data.title.localeCompare(b.entry.data.title);
  });
}

export interface SidebarTopicGroup {
  key: string;
  title: string;
  summary: string;
  order: number;
  url: string;
  notes: EnrichedNote[];
}

export interface SidebarDomainGroup {
  domain: DomainInfo;
  url: string;
  notes: EnrichedNote[];
  topics: SidebarTopicGroup[];
}

export function getSidebarDomains(notes: EnrichedNote[]): SidebarDomainGroup[] {
  const byDomain = new Map<string, EnrichedNote[]>();
  for (const note of notes) {
    const d = note.entry.data.domain;
    if (!domainsMap[d]) continue;
    if (!byDomain.has(d)) byDomain.set(d, []);
    byDomain.get(d)!.push(note);
  }

  const groups: SidebarDomainGroup[] = [];
  for (const [domainKey, domainNotes] of byDomain.entries()) {
    const meta = domainsMap[domainKey];
    const topicMap = new Map<string, EnrichedNote[]>();

    for (const n of domainNotes) {
      if (!topicMap.has(n.topicKey)) topicMap.set(n.topicKey, []);
      topicMap.get(n.topicKey)!.push(n);
    }

    const topics: SidebarTopicGroup[] = Array.from(topicMap.entries())
      .map(([topicKey, tNotes]) => {
        const tMeta = topicsMap[`${domainKey}/${topicKey}`];
        return {
          key: topicKey,
          title: tMeta?.title ?? formatFallbackTitle(topicKey),
          summary: tMeta?.summary ?? '',
          order: tMeta?.order ?? Number.MAX_SAFE_INTEGER,
          url: topicUrl(domainKey, topicKey),
          notes: sortNotes(tNotes),
        };
      })
      .sort((a, b) => (a.order !== b.order ? a.order - b.order : a.title.localeCompare(b.title)));

    const orderedDomainNotes = topics.flatMap((t) => t.notes);

    groups.push({
      domain: { key: domainKey, ...meta },
      url: domainUrl(domainKey),
      notes: orderedDomainNotes,
      topics,
    });
  }

  return groups.sort((a, b) => a.domain.order - b.domain.order);
}

export function getPathsWithSteps(notes: EnrichedNote[]): PathInfo[] {
  return rawPaths.map((p) => {
    const stepMap = new Map<number, PathStepItem>();

    for (const planned of p.planned ?? []) {
      stepMap.set(planned.step, {
        step: planned.step,
        title: planned.title,
        comingSoon: true,
      });
    }

    let publishedCount = 0;
    for (const note of notes) {
      const match = note.entry.data.paths?.find((np) => np.name === p.name);
      if (match) {
        publishedCount++;
        stepMap.set(match.step, {
          step: match.step,
          title: note.entry.data.title,
          slug: note.slug,
          comingSoon: false,
        });
      }
    }

    const steps = Array.from(stepMap.values()).sort((a, b) => a.step - b.step);
    return {
      name: p.name,
      title: p.title,
      description: p.description,
      chapters: p.chapters,
      steps,
      publishedCount,
      totalCount: steps.length,
    };
  });
}

export function getNoteStudyContext(
  note: EnrichedNote,
  sidebarDomains: SidebarDomainGroup[],
  paths: PathInfo[]
): {
  domainGroup: SidebarDomainGroup | null;
  topicGroup: SidebarTopicGroup | null;
  lessonNumber: number;
  lessonTotal: number;
  prev: { title: string; url: string; subtitle?: string } | null;
  next: { title: string; url: string; subtitle?: string } | null;
  activePath: { title: string; step: number; total: number; name: string } | null;
} {
  const domainGroup =
    sidebarDomains.find((d) => d.domain.key === note.entry.data.domain) ?? null;
  const topicIdx =
    domainGroup?.topics.findIndex((t) => t.key === note.topicKey) ?? -1;
  const topicGroup =
    domainGroup && topicIdx >= 0 ? domainGroup.topics[topicIdx] : null;

  const noteIdx = topicGroup
    ? topicGroup.notes.findIndex((n) => n.slug === note.slug)
    : -1;

  const lessonNumber = noteIdx >= 0 ? noteIdx + 1 : 1;
  const lessonTotal = topicGroup ? topicGroup.notes.length : 1;

  let prevNote: EnrichedNote | null = null;
  let prevTopicTitle: string | undefined;
  let nextNote: EnrichedNote | null = null;
  let nextTopicTitle: string | undefined;

  if (topicGroup && noteIdx >= 0) {
    if (noteIdx > 0) {
      prevNote = topicGroup.notes[noteIdx - 1];
    } else if (domainGroup && topicIdx > 0) {
      const prevTopic = domainGroup.topics[topicIdx - 1];
      if (prevTopic.notes.length > 0) {
        prevNote = prevTopic.notes[prevTopic.notes.length - 1];
        prevTopicTitle = prevTopic.title;
      }
    }

    if (noteIdx < topicGroup.notes.length - 1) {
      nextNote = topicGroup.notes[noteIdx + 1];
    } else if (domainGroup && topicIdx < domainGroup.topics.length - 1) {
      const nextTopic = domainGroup.topics[topicIdx + 1];
      if (nextTopic.notes.length > 0) {
        nextNote = nextTopic.notes[0];
        nextTopicTitle = nextTopic.title;
      }
    }
  }

  let activePath: { title: string; step: number; total: number; name: string } | null = null;
  const notePathRef = note.entry.data.paths?.[0];
  if (notePathRef) {
    const pathObj = paths.find((p) => p.name === notePathRef.name);
    if (pathObj) {
      activePath = {
        name: pathObj.name,
        title: pathObj.title,
        step: notePathRef.step,
        total: pathObj.totalCount,
      };
    }
  }

  return {
    domainGroup,
    topicGroup,
    lessonNumber,
    lessonTotal,
    prev: prevNote
      ? {
          title: prevNote.entry.data.title,
          url: prevNote.url,
          subtitle: prevTopicTitle ? `Previous topic: ${prevTopicTitle}` : undefined,
        }
      : null,
    next: nextNote
      ? {
          title: nextNote.entry.data.title,
          url: nextNote.url,
          subtitle: nextTopicTitle ? `Next topic: ${nextTopicTitle}` : undefined,
        }
      : null,
    activePath,
  };
}
