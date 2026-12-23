import { useEffect, useRef, useState } from 'preact/hooks';

type ParamValue = string | number | boolean;
type ParamRecord = Record<string, ParamValue>;

function coerce(raw: string, template: ParamValue): ParamValue {
  if (typeof template === 'boolean') {
    return raw === '1' || raw === 'true';
  }
  if (typeof template === 'number') {
    const n = Number(raw);
    return Number.isFinite(n) ? n : template;
  }
  return raw;
}

function readFromUrl<T extends ParamRecord>(defaults: T): T {
  if (typeof window === 'undefined') return { ...defaults };
  const params = new URLSearchParams(window.location.search);
  const next = { ...defaults };
  for (const key of Object.keys(defaults) as Array<keyof T>) {
    const raw = params.get(String(key));
    if (raw !== null) {
      next[key] = coerce(raw, defaults[key]) as T[keyof T];
    }
  }
  return next;
}

function useDebouncedUrlSync<T extends ParamRecord>(
  state: T,
  defaults: T,
  debounceMs: number
) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      for (const key of Object.keys(defaults) as Array<keyof T>) {
        const val = state[key];
        if (val !== defaults[key] && val !== undefined) {
          params.set(String(key), typeof val === 'boolean' ? (val ? '1' : '0') : String(val));
        }
      }
      const qs = params.toString();
      const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (nextUrl !== currentUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [state, defaults, debounceMs]);
}

export function useUrlState<T extends ParamRecord>(
  defaults: T,
  debounceMs = 150
): [T, (patch: Partial<T>) => void, () => void] {
  const [state, setState] = useState<T>(() => readFromUrl(defaults));
  const defaultsRef = useRef(defaults);

  useDebouncedUrlSync(state, defaultsRef.current, debounceMs);

  const update = (patch: Partial<T>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const reset = () => {
    setState({ ...defaultsRef.current });
  };

  return [state, update, reset];
}

/**
 * Helper to serialize/deserialize string-backed numeric inputs safely.
 */
export function useStringUrlState<T extends Record<string, string>>(
  defaults: T,
  debounceMs = 150
): [T, (key: keyof T, value: string) => void, (patch: Partial<T>) => void, () => void] {
  const [state, setState] = useState<T>(() => readFromUrl(defaults));
  const defaultsRef = useRef(defaults);

  useDebouncedUrlSync(state, defaultsRef.current, debounceMs);

  const setField = (key: keyof T, value: string) => {
    setState((prev) => ({ ...prev, [key]: value }));
  };

  const patch = (next: Partial<T>) => {
    setState((prev) => ({ ...prev, ...next }));
  };

  const reset = () => setState({ ...defaultsRef.current });

  return [state, setField, patch, reset];
}
