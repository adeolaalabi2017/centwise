import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';

interface SavedScenario {
  id: string;
  label: string;
  primaryValue: string;
  primaryLabel: string;
  url: string;
  savedAt: string;
}

const SCENARIO_KEY = 'centwise-saved-scenarios-v1';

function loadScenarios(path: string): SavedScenario[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SCENARIO_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, SavedScenario[]>;
    return Array.isArray(map[path]) ? map[path] : [];
  } catch {
    return [];
  }
}

function persistScenarios(path: string, list: SavedScenario[]) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(SCENARIO_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, SavedScenario[]>) : {};
    map[path] = list;
    window.localStorage.setItem(SCENARIO_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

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
  const [saved, setSaved] = useState<SavedScenario[]>([]);
  const [pathKey, setPathKey] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = window.location.pathname;
    setPathKey(p);
    setSaved(loadScenarios(p));
  }, []);

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
  };

  const saveScenario = () => {
    if (typeof window === 'undefined') return;
    const p = pathKey || window.location.pathname;
    const valueEl = document.querySelector('[data-testid="primary-result"]');
    const labelEl = document.querySelector('.primary-label');
    const primaryValue = valueEl?.textContent?.trim() || 'Saved';
    const primaryLabel = labelEl?.textContent?.trim() || 'Result';
    const defaultName = `Scenario ${saved.length + 1}`;
    const label = window.prompt('Name this scenario:', defaultName)?.trim();
    if (!label) return;
    const entry: SavedScenario = {
      id: String(Date.now()),
      label,
      primaryValue,
      primaryLabel,
      url: `${window.location.pathname}${window.location.search}`,
      savedAt: new Date().toLocaleDateString(),
    };
    const next = [entry, ...saved].slice(0, 12);
    setSaved(next);
    persistScenarios(p, next);
  };

  const deleteScenario = (id: string) => {
    const p = pathKey || window.location.pathname;
    const next = saved.filter((s) => s.id !== id);
    setSaved(next);
    persistScenarios(p, next);
  };

  return (
    <>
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
              <button type="button" class="btn" onClick={saveScenario}>
                Save scenario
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

      {saved.length > 0 && (
        <section class="metrics-card" style="margin-top:20px" aria-label="Saved scenarios comparison">
          <div class="metrics-card-title">Saved Scenarios ({saved.length})</div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>{saved[0].primaryLabel}</th>
                  <th>Saved</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {saved.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.label}</strong></td>
                    <td>{s.primaryValue}</td>
                    <td>{s.savedAt}</td>
                    <td style="display:flex;gap:8px;align-items:center">
                      <a class="btn" href={s.url}>Load</a>
                      <button type="button" class="btn" onClick={() => deleteScenario(s.id)}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
