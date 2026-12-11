// Ranking for the ⌘K palette. Names come first, in tiers: exact, prefix, a word inside the
// name, any substring, then word initials ("dp" → DatePicker). Otherwise every query word
// has to start a word in the name, the text or the category.

export type SearchKind = "component" | "guide" | "section";

export interface SearchEntry {
  kind: SearchKind;
  title: string;
  /** A component's summary, a guide's description, or the page a section belongs to. */
  text: string;
  /** A component's category. */
  meta?: string;
  url: string;
}

export interface SearchHit {
  entry: SearchEntry;
  score: number;
  /** Positions of the matched characters in `entry.title` and `entry.text`. */
  titleMarks: number[];
  textMarks: number[];
}

export interface SearchGroup {
  kind: SearchKind;
  label: string;
  hits: SearchHit[];
}

export const groupLabels: Record<SearchKind, string> = { component: "Components", guide: "Guides", section: "Sections" };
const kinds: SearchKind[] = ["component", "guide", "section"];
const perGroup = 8;

interface Match {
  score: number;
  marks: number[];
}

const range = (start: number, length: number) => Array.from({ length }, (_, k) => start + k);
const letter = /[\p{L}\p{N}]/u;

/** True where a word starts: after a non-letter, or at a capital after a lower-case letter (DatePicker). */
function wordStart(text: string, at: number): boolean {
  if (at === 0) return true;
  const previous = text[at - 1]!;
  const char = text[at]!;
  return !letter.test(previous) || (char !== char.toLowerCase() && previous !== previous.toUpperCase());
}

/** Where the lower-case `needle` first starts a word in `text`, or -1. */
function findWordStart(text: string, needle: string): number {
  const lower = text.toLowerCase();
  for (let at = lower.indexOf(needle); at >= 0; at = lower.indexOf(needle, at + 1)) {
    if (wordStart(text, at)) return at;
  }
  return -1;
}

/** Each character either continues the previous match or starts a word. */
function initials(title: string, query: string): Match | undefined {
  if (query.length < 2) return undefined;
  const lower = title.toLowerCase();
  const marks: number[] = [];
  let at = 0;
  for (const char of query) {
    if (marks.length > 0 && lower[at] === char) {
      marks.push(at++);
      continue;
    }
    while (at < lower.length && !(lower[at] === char && wordStart(title, at))) at++;
    if (at >= lower.length) return undefined;
    marks.push(at++);
  }
  return { score: 300 - Math.min(marks[0]!, 99), marks };
}

function titleMatch(title: string, query: string): Match | undefined {
  const lower = title.toLowerCase();
  if (lower === query) return { score: 1000, marks: range(0, query.length) };
  if (lower.startsWith(query)) return { score: 900 - Math.min(lower.length - query.length, 99), marks: range(0, query.length) };
  const word = findWordStart(title, query);
  if (word >= 0) return { score: 700 - Math.min(word, 99), marks: range(word, query.length) };
  // One or two letters inside a word match almost everything.
  const inside = query.length >= 3 ? lower.indexOf(query) : -1;
  if (inside >= 0) return { score: 500 - Math.min(inside, 99), marks: range(inside, query.length) };
  return initials(title, query);
}

function wordsMatch(entry: SearchEntry, words: string[]): SearchHit | undefined {
  const titleMarks: number[] = [];
  const textMarks: number[] = [];
  let score = 100;
  for (const word of words) {
    const inTitle = findWordStart(entry.title, word);
    if (inTitle >= 0) {
      titleMarks.push(...range(inTitle, word.length));
      score += 20;
      continue;
    }
    if (word.length < 2) return undefined;
    const inText = findWordStart(entry.text, word);
    if (inText >= 0) textMarks.push(...range(inText, word.length));
    else if (!entry.meta || findWordStart(entry.meta, word) < 0) return undefined;
  }
  return { entry, score, titleMarks, textMarks };
}

/** Ranked hits grouped by kind, groups ordered by their best hit. */
export function search(entries: SearchEntry[], query: string): SearchGroup[] {
  const normal = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!normal) return [];
  const compact = normal.replaceAll(" ", "");
  const words = normal.split(" ");
  const hits: SearchHit[] = [];
  for (const entry of entries) {
    let title = titleMatch(entry.title, normal);
    if (compact !== normal) {
      const joined = titleMatch(entry.title, compact);
      if (joined && (!title || joined.score > title.score)) title = joined;
    }
    const hit = title ? { entry, score: title.score, titleMarks: title.marks, textMarks: [] } : wordsMatch(entry, words);
    if (hit) hits.push(hit);
  }
  hits.sort((a, b) => b.score - a.score);
  return kinds
    .map((kind) => ({ kind, label: groupLabels[kind], hits: hits.filter((hit) => hit.entry.kind === kind).slice(0, perGroup) }))
    .filter((group) => group.hits.length > 0)
    .sort((a, b) => b.hits[0]!.score - a.hits[0]!.score);
}

/** `text` split into runs, `mark` on the runs at `marks`. */
export function segments(text: string, marks: number[]): { text: string; mark: boolean }[] {
  const marked = new Set(marks);
  const parts: { text: string; mark: boolean }[] = [];
  for (let at = 0; at < text.length; at++) {
    const mark = marked.has(at);
    const last = parts[parts.length - 1];
    if (last && last.mark === mark) last.text += text[at];
    else parts.push({ text: text[at]!, mark });
  }
  return parts;
}
