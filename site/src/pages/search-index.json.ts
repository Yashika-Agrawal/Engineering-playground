import type { APIRoute } from 'astro';
import { getPublishedNotes } from '../lib/notes';

function toPlainBody(raw: string): string {
  return raw
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_`~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const GET: APIRoute = async () => {
  const notes = await getPublishedNotes();

  const items = notes.map((note) => {
    const data = note.entry.data as typeof note.entry.data & {
      problems?: string[];
    };
    return {
      title: data.title,
      summary: data.summary,
      domain: data.domain,
      tags: data.tags ?? [],
      problems: data.problems ?? [],
      body: toPlainBody(note.entry.body ?? ''),
      url: note.url,
    };
  });

  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
