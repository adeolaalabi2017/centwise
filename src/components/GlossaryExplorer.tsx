import { useEffect, useMemo, useState } from 'preact/hooks';
import { GLOSSARY_CATEGORIES, type GlossaryTerm } from '../data/glossary';

export interface GlossaryCalcLabel {
  slug: string;
  title: string;
}

export function GlossaryExplorer({
  terms,
  calcLabels,
  mode = 'full',
}: {
  terms: GlossaryTerm[];
  calcLabels: Record<string, string>;
  mode?: 'preview' | 'full';
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [selected, setSelected] = useState<GlossaryTerm | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const visibleTerms = useMemo(() => {
    if (mode === 'preview') {
      return terms.slice(0, 12);
    }
    const q = query.trim().toLowerCase();
    const filtered = terms.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.term.toLowerCase().includes(q) ||
        t.shortDef.toLowerCase().includes(q) ||
        t.explanation.toLowerCase().includes(q)
      );
    });
    if (!q) return filtered;
    return filtered.sort((a, b) => {
      const aHit = a.term.toLowerCase().includes(q) ? 0 : 1;
      const bHit = b.term.toLowerCase().includes(q) ? 0 : 1;
      return aHit - bHit;
    });
  }, [terms, query, category, mode]);

  return (
    <div class="glossary-explorer">
      {mode === 'full' && (
        <div class="glossary-controls">
          <label class="sr-only" htmlFor="glossary-search">
            Search glossary terms
          </label>
          <input
            id="glossary-search"
            type="search"
            class="search-input"
            style={{ maxWidth: 460 }}
            placeholder="Search finance terms (e.g. APR, PMI, RMD, DTI)..."
            value={query}
            onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
          />
          <div class="glossary-cats" role="group" aria-label="Filter by category">
            {GLOSSARY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                class={`btn ${category === cat ? 'btn-primary' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      <div class="glossary-grid">
        {visibleTerms.map((item) => (
          <button
            key={item.slug}
            type="button"
            class="glossary-card"
            onClick={() => setSelected(item)}
          >
            <span class="glossary-card-term">{item.term}</span>
            <span class="glossary-card-def">{item.shortDef}</span>
          </button>
        ))}
      </div>

      {visibleTerms.length === 0 && (
        <p class="search-meta">No glossary terms match your search.</p>
      )}

      {selected && (
        <div
          class="modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div
            class="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="glossary-modal-title"
          >
            <div class="modal-head">
              <div>
                <div class="modal-cat">{selected.category}</div>
                <h3 id="glossary-modal-title">{selected.term}</h3>
              </div>
              <button
                type="button"
                class="btn"
                aria-label="Close definition"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
            <p class="modal-body">{selected.explanation}</p>
            {selected.formula && (
              <div class="modal-formula">
                <span class="metric-label">Formula</span>
                <code>{selected.formula}</code>
              </div>
            )}
            <div class="modal-example">
              <span class="metric-label">Example</span>
              <p>{selected.example}</p>
            </div>
            {selected.relatedSlugs.length > 0 && (
              <div class="modal-related">
                <span class="metric-label">Try it with a calculator</span>
                <div class="modal-links">
                  {selected.relatedSlugs.map((slug) => (
                    <a class="btn btn-primary" href={`/${slug}`} key={slug}>
                      {calcLabels[slug] ?? slug}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
