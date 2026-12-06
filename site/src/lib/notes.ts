import { getCollection, type CollectionEntry } from 'astro:content';
import domainsData from '../data/domains.json';
import pathsData from '../data/paths.json';

export type NoteEntry = CollectionEntry<'notes'>;

export interface DomainInfo {
  key: string;
  name: string;
  description: string;
  icon: string;
  order: number;
}

export interface PathStepItem {
  step: number;
  title: string;
  slug?: string;
  comingSoon: boolean;
}

export interface PathInfo {
  name: string;
  title: string;
  description: string;
  steps: PathStepItem[];
  publishedCount: number;
  totalCount: number;
}

export interface EnrichedNote {
  entry: NoteEntry;
  slug: string;
  url: string;
  readTimeMinutes: number;
  hasDiagram: boolean;
  inShort: string | null;
  cleanedBody: string;
}

const domainsMap = domainsData as Record<
  string,
  { name: string; description: string; icon: string; order: number }
>;

const rawPaths = pathsData as Array<{
  name: string;
  title: string;
  description: string;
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
  cleanedBody: string;
  inShort: string | null;
  hasDiagram: boolean;
} {
  let text = body.trim();
  const hasDiagram = /!\[[^\]]*\]\([^)]+\)/.test(text);

  // Remove the leading markdown H1 so the page template renders the single <h1>
  text = text.replace(/^#\s+[^\n]+\n+/, '');

  // Check if the body starts with a blockquote labelled "In short"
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
    text = text.slice(inShortMatch[0].length).trim();
  }

  return { cleanedBody: text, inShort, hasDiagram };
}

export function noteUrl(slug: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/notes/${slug}/`;
}

export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

export async function getPublishedNotes(): Promise<EnrichedNote[]> {
  const entries = await getCollection('notes', ({ data }) => data.status === 'published');
  return entries.map((entry) => {
    const rawBody = entry.body ?? '';
    const { cleanedBody, inShort, hasDiagram } = extractNoteParts(rawBody);
    return {
      entry,
      slug: entry.id,
      url: noteUrl(entry.id),
      readTimeMinutes: computeReadTime(rawBody),
      hasDiagram,
      inShort,
      cleanedBody,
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
  topic: string | null;
  notes: EnrichedNote[];
}

export interface SidebarDomainGroup {
  domain: DomainInfo;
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
  for (const [key, domainNotes] of byDomain.entries()) {
    const meta = domainsMap[key];
    const sorted = sortNotes(domainNotes);

    const topicMap = new Map<string, EnrichedNote[]>();
    for (const n of sorted) {
      const t = n.entry.data.topic ?? '';
      if (!topicMap.has(t)) topicMap.set(t, []);
      topicMap.get(t)!.push(n);
    }

    const topics: SidebarTopicGroup[] = Array.from(topicMap.entries()).map(
      ([topic, tNotes]) => ({
        topic: topic || null,
        notes: sortNotes(tNotes),
      })
    );

    groups.push({
      domain: { key, ...meta },
      notes: sorted,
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
      steps,
      publishedCount,
      totalCount: steps.length,
    };
  });
}

export function getPrevNextForNote(
  note: EnrichedNote,
  allNotes: EnrichedNote[],
  paths: PathInfo[]
): {
  prev: { title: string; url?: string; comingSoon?: boolean } | null;
  next: { title: string; url?: string; comingSoon?: boolean } | null;
  activePath: { title: string; step: number; total: number; name: string } | null;
} {
  const notePathRef = note.entry.data.paths?.[0];
  if (notePathRef) {
    const pathObj = paths.find((p) => p.name === notePathRef.name);
    if (pathObj) {
      const idx = pathObj.steps.findIndex((s) => s.slug === note.slug);
      if (idx !== -1) {
        const prevStep = idx > 0 ? pathObj.steps[idx - 1] : null;
        const nextStep = idx < pathObj.steps.length - 1 ? pathObj.steps[idx + 1] : null;
        return {
          prev: prevStep
            ? {
                title: prevStep.title,
                url: prevStep.slug ? noteUrl(prevStep.slug) : undefined,
                comingSoon: prevStep.comingSoon,
              }
            : null,
          next: nextStep
            ? {
                title: nextStep.title,
                url: nextStep.slug ? noteUrl(nextStep.slug) : undefined,
                comingSoon: nextStep.comingSoon,
              }
            : null,
          activePath: {
            name: pathObj.name,
            title: pathObj.title,
            step: notePathRef.step,
            total: pathObj.totalCount,
          },
        };
      }
    }
  }

  // Fallback to domain order
  const domainNotes = sortNotes(
    allNotes.filter((n) => n.entry.data.domain === note.entry.data.domain)
  );
  const idx = domainNotes.findIndex((n) => n.slug === note.slug);
  const prevNote = idx > 0 ? domainNotes[idx - 1] : null;
  const nextNote = idx >= 0 && idx < domainNotes.length - 1 ? domainNotes[idx + 1] : null;

  return {
    prev: prevNote ? { title: prevNote.entry.data.title, url: prevNote.url } : null,
    next: nextNote ? { title: nextNote.entry.data.title, url: nextNote.url } : null,
    activePath: null,
  };
}
