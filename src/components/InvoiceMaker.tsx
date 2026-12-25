import { useEffect, useMemo, useState } from 'preact/hooks';

interface LineItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

interface InvoiceState {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  fromName: string;
  fromDetails: string;
  toName: string;
  toDetails: string;
  items: LineItem[];
  discountPct: number;
  taxPct: number;
  notes: string;
  terms: string;
}

const STORAGE_KEY = 'centwise-invoice-draft-v1';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'AED'] as const;

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function plusDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function createInitialInvoice(): InvoiceState {
  return {
    invoiceNumber: 'INV-001',
    issueDate: todayISO(),
    dueDate: plusDaysISO(14),
    currency: 'USD',
    fromName: '',
    fromDetails: '',
    toName: '',
    toDetails: '',
    items: [
      { id: '1', description: 'Consulting services', qty: 1, rate: 500 },
    ],
    discountPct: 0,
    taxPct: 0,
    notes: 'Thank you for your business!',
    terms: 'Payment due within 14 days.',
  };
}

function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function InvoiceMaker() {
  const [inv, setInv] = useState<InvoiceState>(() => createInitialInvoice());
  const [hydrated, setHydrated] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<InvoiceState>;
        if (parsed && Array.isArray(parsed.items)) {
          setInv({ ...createInitialInvoice(), ...parsed });
        }
      }
    } catch {
      // ignore invalid localStorage data
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(inv));
    } catch {
      // ignore quota/privacy errors
    }
  }, [inv, hydrated]);

  const totals = useMemo(() => {
    const subtotal = inv.items.reduce(
      (sum, item) => sum + Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0),
      0
    );
    const discountAmount = subtotal * (Math.max(0, Math.min(100, Number(inv.discountPct) || 0)) / 100);
    const taxable = Math.max(0, subtotal - discountAmount);
    const taxAmount = taxable * (Math.max(0, Math.min(100, Number(inv.taxPct) || 0)) / 100);
    const total = taxable + taxAmount;
    return { subtotal, discountAmount, taxAmount, total };
  }, [inv.items, inv.discountPct, inv.taxPct]);

  const updateField = <K extends keyof InvoiceState>(key: K, value: InvoiceState[K]) => {
    setInv((prev) => ({ ...prev, [key]: value }));
  };

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setInv((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addItem = () => {
    setInv((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, description: '', qty: 1, rate: 0 },
      ],
    }));
  };

  const removeItem = (id: string) => {
    setInv((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((item) => item.id !== id) : prev.items,
    }));
  };

  const handleSave = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(inv));
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1800);
    } catch {
      // ignore storage errors
    }
  };

  const handleReset = () => {
    if (typeof window !== 'undefined' && !window.confirm('Clear this invoice draft and start fresh?')) {
      return;
    }
    setInv(createInitialInvoice());
  };

  return (
    <div class="invoice-wrap">
      <div class="invoice-actions no-print">
        <button type="button" class="btn btn-primary" onClick={() => window.print()}>
          Print / Save as PDF
        </button>
        <button type="button" class="btn" onClick={handleSave}>
          {savedNotice ? 'Draft saved!' : 'Save draft'}
        </button>
        <button type="button" class="btn" onClick={handleReset}>
          Reset
        </button>
      </div>

      <div class="invoice-sheet">
        <div class="invoice-head">
          <div>
            <h2 class="invoice-brand">INVOICE</h2>
            <p class="invoice-meta-sub">Free client-side invoice generator</p>
          </div>
          <div class="invoice-meta-grid">
            <label>
              <span>Invoice #</span>
              <input
                type="text"
                value={inv.invoiceNumber}
                onInput={(e) => updateField('invoiceNumber', (e.target as HTMLInputElement).value)}
              />
            </label>
            <label>
              <span>Currency</span>
              <select
                value={inv.currency}
                onChange={(e) => updateField('currency', (e.target as HTMLSelectElement).value)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Issue Date</span>
              <input
                type="date"
                value={inv.issueDate}
                onInput={(e) => updateField('issueDate', (e.target as HTMLInputElement).value)}
              />
            </label>
            <label>
              <span>Due Date</span>
              <input
                type="date"
                value={inv.dueDate}
                onInput={(e) => updateField('dueDate', (e.target as HTMLInputElement).value)}
              />
            </label>
          </div>
        </div>

        <div class="invoice-parties">
          <div class="invoice-party">
            <h3>From</h3>
            <input
              type="text"
              placeholder="Your name or business"
              value={inv.fromName}
              onInput={(e) => updateField('fromName', (e.target as HTMLInputElement).value)}
            />
            <textarea
              rows={3}
              placeholder="Address, email, phone, tax ID..."
              value={inv.fromDetails}
              onInput={(e) => updateField('fromDetails', (e.target as HTMLTextAreaElement).value)}
            />
          </div>
          <div class="invoice-party">
            <h3>Bill To</h3>
            <input
              type="text"
              placeholder="Client name or company"
              value={inv.toName}
              onInput={(e) => updateField('toName', (e.target as HTMLInputElement).value)}
            />
            <textarea
              rows={3}
              placeholder="Client address, email..."
              value={inv.toDetails}
              onInput={(e) => updateField('toDetails', (e.target as HTMLTextAreaElement).value)}
            />
          </div>
        </div>

        <div class="table-scroll">
          <table class="invoice-table">
            <thead>
              <tr>
                <th>Description</th>
                <th style="width:90px">Qty</th>
                <th style="width:130px">Rate</th>
                <th style="width:130px;text-align:right">Amount</th>
                <th class="no-print" style="width:52px"></th>
              </tr>
            </thead>
            <tbody>
              {inv.items.map((item) => {
                const amount = Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0);
                return (
                  <tr key={item.id}>
                    <td>
                      <input
                        type="text"
                        placeholder="Item or service description"
                        value={item.description}
                        onInput={(e) => updateItem(item.id, { description: (e.target as HTMLInputElement).value })}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.qty}
                        onInput={(e) => updateItem(item.id, { qty: Number((e.target as HTMLInputElement).value) || 0 })}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.rate}
                        onInput={(e) => updateItem(item.id, { rate: Number((e.target as HTMLInputElement).value) || 0 })}
                      />
                    </td>
                    <td class="invoice-amount">{formatMoney(amount, inv.currency)}</td>
                    <td class="no-print">
                      <button
                        type="button"
                        class="btn invoice-remove-btn"
                        aria-label="Remove line item"
                        onClick={() => removeItem(item.id)}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div class="no-print" style="margin-top:10px">
          <button type="button" class="btn" onClick={addItem}>+ Add line item</button>
        </div>

        <div class="invoice-bottom">
          <div class="invoice-notes">
            <label>
              <span>Notes</span>
              <textarea
                rows={2}
                value={inv.notes}
                onInput={(e) => updateField('notes', (e.target as HTMLTextAreaElement).value)}
              />
            </label>
            <label>
              <span>Payment Terms</span>
              <textarea
                rows={2}
                value={inv.terms}
                onInput={(e) => updateField('terms', (e.target as HTMLTextAreaElement).value)}
              />
            </label>
          </div>

          <div class="invoice-totals">
            <div class="invoice-total-row">
              <span>Subtotal</span>
              <strong>{formatMoney(totals.subtotal, inv.currency)}</strong>
            </div>
            <div class="invoice-total-row">
              <span style="display:flex;align-items:center;gap:6px">
                Discount %
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  class="invoice-mini-input"
                  value={inv.discountPct}
                  onInput={(e) => updateField('discountPct', Number((e.target as HTMLInputElement).value) || 0)}
                />
              </span>
              <strong>−{formatMoney(totals.discountAmount, inv.currency)}</strong>
            </div>
            <div class="invoice-total-row">
              <span style="display:flex;align-items:center;gap:6px">
                Tax / VAT %
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  class="invoice-mini-input"
                  value={inv.taxPct}
                  onInput={(e) => updateField('taxPct', Number((e.target as HTMLInputElement).value) || 0)}
                />
              </span>
              <strong>{formatMoney(totals.taxAmount, inv.currency)}</strong>
            </div>
            <div class="invoice-total-row is-grand">
              <span>Total</span>
              <strong data-testid="invoice-total">{formatMoney(totals.total, inv.currency)}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
