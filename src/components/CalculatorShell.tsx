import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';

export function CalculatorShell({
  inputs,
  results,
  onReset,
}: {
  inputs: ComponentChildren;
  results: ComponentChildren;
  onReset?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
  };

  return (
    <div class="calc-shell">
      <div class="inputs-panel">
        <form
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          {inputs}
          <div class="inputs-actions">
            <button type="button" class="btn" onClick={copyShareLink}>
              {copied ? 'Link copied' : 'Copy share link'}
            </button>
            {onReset && (
              <button type="button" class="btn" onClick={onReset}>
                Reset
              </button>
            )}
          </div>
        </form>
      </div>
      <div class="results-panel" aria-live="polite">
        {results}
      </div>
    </div>
  );
}
