import { useEffect, useMemo, useState } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { FieldRow, NumberField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import snapshot from '../../data/fx-snapshot.json';
import { formatCurrencyCode, formatNumber, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

const CACHE_KEY = 'fx-rates-usd-v1';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

interface FxPayload {
  date: string;
  rates: Record<string, number>;
  sourceLabel: string;
}

export default function CurrencyCalc() {
  const [s, set, , reset] = useStringUrlState({
    amount: '100',
    from: 'USD',
    to: 'EUR',
  });

  const [fx, setFx] = useState<FxPayload>({
    date: snapshot.asOf,
    rates: snapshot.rates as Record<string, number>,
    sourceLabel: `Snapshot (${snapshot.asOf})`,
  });

  useEffect(() => {
    let active = true;
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { ts: number; data: FxPayload };
        if (Date.now() - parsed.ts < CACHE_TTL_MS && parsed.data?.rates?.USD) {
          setFx(parsed.data);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    fetch('https://api.frankfurter.dev/v1/latest?base=USD')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.rates) return;
        const payload: FxPayload = {
          date: json.date,
          rates: { USD: 1, ...json.rates },
          sourceLabel: `Frankfurter live (${json.date})`,
        };
        setFx(payload);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: payload }));
        } catch {
          // ignore
        }
      })
      .catch(() => {
        // Keep bundled fallback snapshot
      });

    return () => {
      active = false;
    };
  }, []);

  const currencies = useMemo(() => Object.keys(fx.rates).sort(), [fx.rates]);

  const res = useMemo(() => {
    const amt = parseNum(s.amount);
    const rFrom = fx.rates[s.from];
    const rTo = fx.rates[s.to];
    if (amt === null || amt < 0 || !rFrom || !rTo) return null;
    const rate = rTo / rFrom;
    return { converted: amt * rate, rate, inverse: 1 / rate };
  }, [s, fx]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <NumberField label="Amount" name="amount" value={s.amount} onChange={(v) => set('amount', v)} />
          <FieldRow>
            <SelectField
              label="From"
              name="from"
              value={s.from}
              onChange={(v) => set('from', v)}
              options={currencies.map((c) => ({ value: c, label: c }))}
            />
            <SelectField
              label="To"
              name="to"
              value={s.to}
              onChange={(v) => set('to', v)}
              options={currencies.map((c) => ({ value: c, label: c }))}
            />
          </FieldRow>
          <button
            type="button"
            class="btn"
            onClick={() => {
              const prevFrom = s.from;
              set('from', s.to);
              set('to', prevFrom);
            }}
          >
            Swap currencies
          </button>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label={`${s.amount} ${s.from} =`}
              value={formatCurrencyCode(res.converted, s.to)}
              sub={`Rates source: ${fx.sourceLabel}`}
            />
            <MetricsGrid
              items={[
                { label: `1 ${s.from} → ${s.to}`, value: formatNumber(res.rate, 4) },
                { label: `1 ${s.to} → ${s.from}`, value: formatNumber(res.inverse, 4) },
              ]}
            />
          </>
        ) : (
          <EmptyState />
        )
      }
    />
  );
}
