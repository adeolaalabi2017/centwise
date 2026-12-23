import { useEffect, useMemo, useRef, useState } from 'preact/hooks';

export interface QuickSearchItem {
  title: string;
  subtitle: string;
  href: string;
  kind: 'Calculator' | 'Guide' | 'Glossary' | 'Lesson';
}

export function GlobalSearch({ items }: { items: QuickSearchItem[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setQuery('');
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items
      .filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          it.subtitle.toLowerCase().includes(q) ||
          it.kind.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [items, query]);

  return (
    <>
      <button
        type="button"
        class="theme-btn global-search-trigger"
        onClick={() => setOpen(true)}
        aria-label="Search site (Cmd+K)"
        title="Search site (Cmd+K)"
      >
        Search <kbd>⌘K</kbd>
      </button>

      {open && (
        <div
          class="cmdk-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Quick search"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div class="cmdk-panel">
            <input
              ref={inputRef}
              type="search"
              class="cmdk-input"
              placeholder="Jump to a calculator, guide, glossary term, or lesson…"
              value={query}
              onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
            />
            <ul class="cmdk-list">
              {results.map((it) => (
                <li key={`${it.kind}-${it.href}-${it.title}`}>
                  <a href={it.href} class="cmdk-item" onClick={() => setOpen(false)}>
                    <span>
                      <strong>{it.title}</strong>
                      <small>{it.subtitle}</small>
                    </span>
                    <span class="cmdk-kind">{it.kind}</span>
                  </a>
                </li>
              ))}
              {results.length === 0 && (
                <li class="cmdk-empty">No matches for &ldquo;{query}&rdquo;</li>
              )}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
