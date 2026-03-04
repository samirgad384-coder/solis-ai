export interface MemoryEntry {
  id: string;
  content: string;
  createdAt: string;
  conversationId: string;
}

const MEMORY_STORAGE_KEY = 'solis-long-term-memory-v1';
const MAX_ENTRIES = 200;
const MAX_CONTEXT_CHARS = 2200;

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();

const shortId = () => Math.random().toString(36).slice(2, 10);

export function loadLongTermMemory(): MemoryEntry[] {
  if (typeof window === 'undefined') return [];

  const raw = window.localStorage.getItem(MEMORY_STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw) as MemoryEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry) => Boolean(entry?.content));
  } catch {
    return [];
  }
}

export function saveLongTermMemory(entries: MemoryEntry[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(entries));
}

export function clearLongTermMemory(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(MEMORY_STORAGE_KEY);
}

export function rememberUserMessage(
  previous: MemoryEntry[],
  userMessage: string,
  conversationId: string,
): MemoryEntry[] {
  const clean = userMessage.trim();
  if (clean.length < 8) return previous;

  const normalized = normalize(clean);
  const hasDuplicate = previous.some((entry) => normalize(entry.content) === normalized);
  if (hasDuplicate) return previous;

  const next: MemoryEntry[] = [
    ...previous,
    {
      id: shortId(),
      content: clean,
      createdAt: new Date().toISOString(),
      conversationId,
    },
  ];

  if (next.length > MAX_ENTRIES) {
    return next.slice(next.length - MAX_ENTRIES);
  }

  return next;
}

export function buildMemoryContext(entries: MemoryEntry[]): string {
  if (!entries.length) return '';

  const recent = [...entries]
    .slice(-24)
    .map((entry) => `- ${entry.content}`)
    .join('\n');

  const trimmed = recent.length > MAX_CONTEXT_CHARS ? recent.slice(recent.length - MAX_CONTEXT_CHARS) : recent;

  return [
    'Long-term memory from previous user conversations (can span days):',
    'Use it only when relevant, and do not hallucinate missing details.',
    trimmed,
  ].join('\n');
}
