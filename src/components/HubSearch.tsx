import Fuse from 'fuse.js';
import { useMemo, useState } from 'preact/hooks';

export interface SearchItem {
  slug: string;
  title: string;
  category: string;
  description: string;
  keywords: string[];
}

export function HubSearch({ items }: { items: SearchItem[] }) {
  const [query, setQuery] = useState('');

  const fuse = useMemo(
    () =>
      new Fuse(items, {
        keys: ['title', 'keywords', 'description', 'category'],
        threshold: 0.35,
      }),
    [items]
  );

  const matches = useMemo(() => {
    const q = query.trim();
    if (!q) return null;
    return fuse.search(q).map((r) => r.item);
  }, [fuse, query]);

  return (
    <div class="search-wrap">
      <label class="sr-only" htmlFor="hub-search">
        Search calculators
      </label>
      <input
        id="hub-search"
        type="search"
        class="search-input"
        placeholder="Search calculators (mortgage, 401k, tax)..."
        value={query}
        onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
      />
      {matches !== null && (
        <div style={{ marginTop: 10 }}>
          <div class="search-meta">
            {matches.length} {matches.length === 1 ? 'result' : 'results'}
          </div>
          {matches.length > 0 ? (
            <ul class="calc-grid" style={{ marginTop: 8 }}>
              {matches.map((m) => (
                <li key={m.slug}>
                  <a class="calc-link" href={`/${m.slug}`}>
                    <span class="calc-link-title">{m.title}</span>
                    <span class="calc-link-desc">{m.description}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div class="search-meta">No matching calculators. Try another term.</div>
          )}
        </div>
      )}
    </div>
  );
}
