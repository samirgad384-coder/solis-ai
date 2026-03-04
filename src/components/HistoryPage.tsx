import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock3,
  Search,
  Star,
  Pin,
  Trash2,
  ArrowUpDown,
  MessageCircle,
  CalendarDays,
  Sparkles,
  Plus,
} from 'lucide-react';

export interface HistoryConversation {
  id: string;
  title: string;
  date: Date;
  messageCount: number;
  model: string;
}

interface HistoryPageProps {
  conversations: HistoryConversation[];
  activeConversationId?: string;
  onOpenConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onCreateConversation: () => void;
}

type HistoryTab = 'all' | 'starred' | 'pinned';
type SortMode = 'newest' | 'oldest' | 'az';

const STARRED_STORAGE_KEY = 'solis-history-starred';
const PINNED_STORAGE_KEY = 'solis-history-pinned';

const formatModelName = (modelId: string) => {
  if (modelId.includes('opus')) return 'Claude Opus';
  if (modelId.includes('sonnet')) return 'Claude Sonnet';
  if (modelId.includes('haiku')) return 'Claude Haiku';
  if (modelId.includes('gpt-4o')) return 'GPT-4o';
  return 'Custom Model';
};

const getDateGroup = (date: Date) => {
  const now = new Date();
  const target = new Date(date);
  const diffDays = Math.floor((now.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays <= 7) return 'Previous 7 days';
  if (diffDays <= 30) return 'Previous 30 days';
  return 'Older';
};

const dateGroupOrder = ['Today', 'Yesterday', 'Previous 7 days', 'Previous 30 days', 'Older'];

export const HistoryPage: React.FC<HistoryPageProps> = ({
  conversations,
  activeConversationId,
  onOpenConversation,
  onDeleteConversation,
  onCreateConversation,
}) => {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<HistoryTab>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);

  useEffect(() => {
    const savedStarred = localStorage.getItem(STARRED_STORAGE_KEY);
    const savedPinned = localStorage.getItem(PINNED_STORAGE_KEY);
    if (savedStarred) setStarredIds(JSON.parse(savedStarred));
    if (savedPinned) setPinnedIds(JSON.parse(savedPinned));
  }, []);

  useEffect(() => {
    localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify(starredIds));
  }, [starredIds]);

  useEffect(() => {
    localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(pinnedIds));
  }, [pinnedIds]);

  const toggleStar = (id: string) => {
    setStarredIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]));
  };

  const togglePin = (id: string) => {
    setPinnedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]));
  };

  const filteredConversations = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    let items = [...conversations];

    if (tab === 'starred') {
      items = items.filter((item) => starredIds.includes(item.id));
    } else if (tab === 'pinned') {
      items = items.filter((item) => pinnedIds.includes(item.id));
    }

    if (normalizedQuery) {
      items = items.filter((item) => item.title.toLowerCase().includes(normalizedQuery));
    }

    items.sort((a, b) => {
      if (sortMode === 'az') return a.title.localeCompare(b.title);
      if (sortMode === 'oldest') return a.date.getTime() - b.date.getTime();
      return b.date.getTime() - a.date.getTime();
    });

    const pinnedSet = new Set(pinnedIds);
    items.sort((a, b) => Number(pinnedSet.has(b.id)) - Number(pinnedSet.has(a.id)));

    return items;
  }, [conversations, pinnedIds, query, sortMode, starredIds, tab]);

  const grouped = useMemo(() => {
    const buckets: Record<string, HistoryConversation[]> = {};
    for (const conversation of filteredConversations) {
      const group = getDateGroup(conversation.date);
      if (!buckets[group]) buckets[group] = [];
      buckets[group].push(conversation);
    }
    return dateGroupOrder
      .filter((group) => buckets[group]?.length)
      .map((group) => ({ group, items: buckets[group] }));
  }, [filteredConversations]);

  const totalMessages = useMemo(
    () => conversations.reduce((sum, conversation) => sum + conversation.messageCount, 0),
    [conversations]
  );

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[980px] px-5 py-8 sm:px-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[hsl(var(--foreground))]">History</h1>
            <p className="mt-2 text-sm text-[hsl(var(--foreground-muted))]">
              Explore, organize, and reopen previous AI conversations.
            </p>
          </div>

          <button
            onClick={onCreateConversation}
            className="inline-flex items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--background-paper))] px-4 py-2 text-sm font-medium text-[hsl(var(--foreground))] transition-colors hover:bg-[hsl(var(--muted))]"
          >
            <Plus className="h-4 w-4" />
            New conversation
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background-paper))] p-3">
            <p className="text-[11px] uppercase tracking-[0.11em] text-[hsl(var(--foreground-subtle))]">Conversations</p>
            <p className="mt-1 text-xl font-semibold text-[hsl(var(--foreground))]">{conversations.length}</p>
          </div>
          <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background-paper))] p-3">
            <p className="text-[11px] uppercase tracking-[0.11em] text-[hsl(var(--foreground-subtle))]">Messages</p>
            <p className="mt-1 text-xl font-semibold text-[hsl(var(--foreground))]">{totalMessages}</p>
          </div>
          <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background-paper))] p-3">
            <p className="text-[11px] uppercase tracking-[0.11em] text-[hsl(var(--foreground-subtle))]">Starred</p>
            <p className="mt-1 text-xl font-semibold text-[hsl(var(--foreground))]">{starredIds.length}</p>
          </div>
          <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background-paper))] p-3">
            <p className="text-[11px] uppercase tracking-[0.11em] text-[hsl(var(--foreground-subtle))]">Pinned</p>
            <p className="mt-1 text-xl font-semibold text-[hsl(var(--foreground))]">{pinnedIds.length}</p>
          </div>
        </div>

        <div className="mb-5 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background-paper))] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--foreground-subtle))]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search conversations"
                className="h-10 w-full rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--background))] pl-9 pr-3 text-sm text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--foreground-subtle))] focus:border-[hsl(var(--border-strong))]"
              />
            </div>

            <div className="inline-flex items-center rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'starred', label: 'Starred' },
                  { id: 'pinned', label: 'Pinned' },
                ] as { id: HistoryTab; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    tab === item.id
                      ? 'bg-[hsl(var(--accent-muted))] text-[hsl(var(--foreground))]'
                      : 'text-[hsl(var(--foreground-muted))] hover:text-[hsl(var(--foreground))]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              onClick={() =>
                setSortMode((prev) => (prev === 'newest' ? 'oldest' : prev === 'oldest' ? 'az' : 'newest'))
              }
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 text-xs font-medium text-[hsl(var(--foreground-muted))] transition-colors hover:text-[hsl(var(--foreground))]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortMode === 'newest' ? 'Newest' : sortMode === 'oldest' ? 'Oldest' : 'A-Z'}
            </button>
          </div>
        </div>

        {grouped.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--background-paper))] px-6 py-14 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-[hsl(var(--foreground-subtle))]" />
            <h3 className="mt-3 text-lg font-semibold text-[hsl(var(--foreground))]">No matching conversations</h3>
            <p className="mt-2 text-sm text-[hsl(var(--foreground-muted))]">
              Try another keyword or create a new conversation.
            </p>
            <button
              onClick={onCreateConversation}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-4 py-2 text-sm font-medium text-[hsl(var(--foreground))] transition-colors hover:bg-[hsl(var(--muted))]"
            >
              <Plus className="h-4 w-4" />
              Start new chat
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {grouped.map(({ group, items }) => (
              <section key={group}>
                <div className="mb-2 flex items-center gap-2 px-1">
                  {group === 'Today' ? (
                    <Clock3 className="h-3.5 w-3.5 text-[hsl(var(--foreground-subtle))]" />
                  ) : (
                    <CalendarDays className="h-3.5 w-3.5 text-[hsl(var(--foreground-subtle))]" />
                  )}
                  <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[hsl(var(--foreground-subtle))]">
                    {group}
                  </h2>
                </div>

                <div className="space-y-2">
                  {items.map((conversation) => {
                    const isActive = conversation.id === activeConversationId;
                    const isStarred = starredIds.includes(conversation.id);
                    const isPinned = pinnedIds.includes(conversation.id);

                    return (
                      <div
                        key={conversation.id}
                        className={`group rounded-2xl border px-3 py-3 transition-colors ${
                          isActive
                            ? 'border-[hsl(var(--accent))]/35 bg-[hsl(var(--accent-muted))]/35'
                            : 'border-[hsl(var(--border))] bg-[hsl(var(--background-paper))] hover:bg-[hsl(var(--muted))]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <button
                            onClick={() => onOpenConversation(conversation.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <p className="truncate text-sm font-medium text-[hsl(var(--foreground))]">{conversation.title}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[hsl(var(--foreground-muted))]">
                              <span className="inline-flex items-center gap-1">
                                <MessageCircle className="h-3 w-3" />
                                {conversation.messageCount} messages
                              </span>
                              <span>•</span>
                              <span>{formatModelName(conversation.model)}</span>
                              <span>•</span>
                              <span>{conversation.date.toLocaleDateString()}</span>
                            </div>
                          </button>

                          <div className="flex shrink-0 items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => toggleStar(conversation.id)}
                              className={`rounded-full p-2 transition-colors ${
                                isStarred
                                  ? 'text-amber-500 bg-amber-500/10 hover:bg-amber-500/20'
                                  : 'text-[hsl(var(--foreground-subtle))] hover:bg-[hsl(var(--background))]'
                              }`}
                              title={isStarred ? 'Unstar' : 'Star'}
                            >
                              <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-current' : ''}`} />
                            </button>

                            <button
                              onClick={() => togglePin(conversation.id)}
                              className={`rounded-full p-2 transition-colors ${
                                isPinned
                                  ? 'text-[hsl(var(--accent))] bg-[hsl(var(--accent-muted))] hover:bg-[hsl(var(--accent-muted))]/80'
                                  : 'text-[hsl(var(--foreground-subtle))] hover:bg-[hsl(var(--background))]'
                              }`}
                              title={isPinned ? 'Unpin' : 'Pin'}
                            >
                              <Pin className={`h-3.5 w-3.5 ${isPinned ? 'fill-current' : ''}`} />
                            </button>

                            <button
                              onClick={() => onDeleteConversation(conversation.id)}
                              className="rounded-full p-2 text-[hsl(var(--foreground-subtle))] transition-colors hover:bg-red-500/10 hover:text-red-600"
                              title="Delete conversation"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
