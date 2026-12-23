import { useEffect, useState } from 'preact/hooks';
import type { FunctionComponent } from 'preact';

const loaders = import.meta.glob<{ default: FunctionComponent }>('../calculators/pages/*.tsx');

export function CalculatorLoader({ slug }: { slug: string }) {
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
  if (!Comp) return <div class="empty-state">Loading calculator…</div>;
  return <Comp />;
}
