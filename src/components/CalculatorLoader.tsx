import { useEffect, useState } from 'preact/hooks';
import type { FunctionComponent } from 'preact';

const loaders = import.meta.glob<{ default: FunctionComponent }>('../calculators/pages/*.tsx');

export function CalculatorLoader({
  slug,
  title,
  description,
}: {
  slug: string;
  title?: string;
  description?: string;
}) {
  const [Comp, setComp] = useState<FunctionComponent | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const key = `../calculators/pages/${slug}.tsx`;
    const loader = loaders[key];
    if (!loader) {
      setError(`Calculator "${slug}" not found.`);
      return;
    }
    loader()
      .then((mod) => {
        if (active) setComp(() => mod.default);
      })
      .catch((err) => {
        if (active) setError(String(err));
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (error) return <div class="empty-state">{error}</div>;
  if (!Comp) {
    return (
      <div class="calc-shell" aria-busy="true">
        <div class="inputs-panel">
          <div class="empty-state" style="text-align:left">
            <strong>{title ?? 'Interactive Calculator'}</strong>
            <p style="margin:6px 0 0;color:var(--ink-muted)">
              {description ?? 'Loading interactive controls…'}
            </p>
          </div>
        </div>
        <div class="results-panel">
          <div class="primary-result">
            <div class="primary-label">Initializing</div>
            <div class="primary-value" style="font-size:1.4rem">Loading calculator…</div>
          </div>
        </div>
      </div>
    );
  }
  return <Comp />;
}
