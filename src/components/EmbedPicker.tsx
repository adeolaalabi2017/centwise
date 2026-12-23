import { useMemo, useState } from 'preact/hooks';

export interface EmbedCalcOption {
  slug: string;
  title: string;
}

export function EmbedPicker({
  calculators,
  siteUrl,
  siteName,
}: {
  calculators: EmbedCalcOption[];
  siteUrl: string;
  siteName: string;
}) {
  const [slug, setSlug] = useState(calculators[0]?.slug ?? 'mortgage');
  const [height, setHeight] = useState('720');
  const [copied, setCopied] = useState(false);

  const selected = useMemo(
    () => calculators.find((c) => c.slug === slug) ?? calculators[0],
    [calculators, slug]
  );

  const origin =
    typeof window !== 'undefined' && window.location.origin ? window.location.origin : siteUrl;

  const snippet = useMemo(() => {
    const cleanSite = siteUrl.replace(/\/$/, '');
    return `<iframe src="${cleanSite}/embed/${selected.slug}" width="100%" height="${height}" style="border:1px solid #e4e4e7;border-radius:16px;" loading="lazy" title="${selected.title}"></iframe>\n<p style="font-size:13px;margin:6px 0 0;">Powered by <a href="${cleanSite}/${selected.slug}" target="_blank" rel="noopener">${siteName} ${selected.title}</a></p>`;
  }, [selected, height, siteUrl, siteName]);

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable
    }
  };

  return (
    <div class="embed-picker">
      <div class="inputs-panel" style={{ maxWidth: 680 }}>
        <div class="field-row">
          <div class="field">
            <label htmlFor="embed-calc-select">Choose a calculator</label>
            <select
              id="embed-calc-select"
              value={slug}
              onChange={(e) => setSlug((e.currentTarget as HTMLSelectElement).value)}
            >
              {calculators.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div class="field">
            <label htmlFor="embed-height">Iframe height (px)</label>
            <div class="field-control">
              <input
                id="embed-height"
                type="text"
                inputMode="numeric"
                value={height}
                onInput={(e) => setHeight((e.currentTarget as HTMLInputElement).value.replace(/[^\d]/g, '') || '650')}
              />
              <span class="field-adornment" aria-hidden="true">px</span>
            </div>
          </div>
        </div>

        <div class="field">
          <label htmlFor="embed-code">Copy &amp; paste HTML snippet</label>
          <textarea id="embed-code" readOnly rows={4} value={snippet} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }} />
        </div>

        <button type="button" class="btn btn-primary" onClick={copySnippet}>
          {copied ? 'Snippet copied!' : 'Copy embed code'}
        </button>
      </div>

      <div class="pseo-section">
        <h2>Live preview: {selected.title}</h2>
        <iframe
          src={`${origin}/embed/${selected.slug}`}
          title={`Preview of ${selected.title}`}
          style={{
            width: '100%',
            height: `${Math.max(420, Math.min(1200, Number(height) || 720))}px`,
            border: '1px solid var(--border)',
            borderRadius: '20px',
            background: 'var(--surface)',
          }}
        />
      </div>
    </div>
  );
}
