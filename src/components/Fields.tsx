import type { JSX } from 'preact';
import { useId } from 'preact/hooks';
import { formatCurrency, formatNumber, parseNum } from '../lib/format';

export interface SliderConfig {
  min: number;
  max: number;
  step: number;
}

interface BaseFieldProps {
  label: string;
  name?: string;
  help?: string;
  error?: string | null;
}

interface InputFieldProps extends BaseFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  step?: string;
  min?: string;
  max?: string;
  inputMode?: 'decimal' | 'numeric' | 'text';
  slider?: SliderConfig;
}

export function BaseInputField({
  label,
  name,
  value,
  onChange,
  placeholder,
  prefix,
  suffix,
  help,
  error,
  inputMode = 'decimal',
  slider,
}: InputFieldProps) {
  const autoId = useId();
  const id = name ? `field-${name}` : autoId;
  const errId = `${id}-err`;
  const helpId = `${id}-help`;

  const parsed = parseNum(value);
  const clamped =
    slider && parsed !== null
      ? Math.min(slider.max, Math.max(slider.min, parsed))
      : slider
        ? slider.min
        : 0;
  const pct =
    slider && slider.max > slider.min ? ((clamped - slider.min) / (slider.max - slider.min)) * 100 : 0;

  return (
    <div class="field">
      <label htmlFor={id}>{label}</label>
      <div class="field-control">
        {prefix && <span class="field-adornment" aria-hidden="true">{prefix}</span>}
        <input
          id={id}
          name={name}
          type="text"
          inputMode={inputMode}
          value={value}
          placeholder={placeholder}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errId : help ? helpId : undefined}
          onInput={(e) => onChange((e.currentTarget as HTMLInputElement).value)}
        />
        {suffix && <span class="field-adornment" aria-hidden="true">{suffix}</span>}
      </div>
      {slider && (
        <input
          type="range"
          class="field-slider"
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={clamped}
          aria-label={`${label} slider`}
          style={{ '--slider-pct': `${pct.toFixed(2)}%` } as Record<string, string>}
          onInput={(e) => onChange((e.currentTarget as HTMLInputElement).value)}
        />
      )}
      {error && (
        <div id={errId} class="field-error" role="alert">
          {error}
        </div>
      )}
      {!error && help && (
        <div id={helpId} class="field-help">
          {help}
        </div>
      )}
    </div>
  );
}

export function CurrencyField(props: Omit<InputFieldProps, 'prefix'>) {
  return <BaseInputField {...props} prefix="$" inputMode="decimal" />;
}

export function PercentField(props: Omit<InputFieldProps, 'suffix'>) {
  return <BaseInputField {...props} suffix="%" inputMode="decimal" />;
}

export function NumberField(props: InputFieldProps) {
  return <BaseInputField {...props} inputMode={props.inputMode ?? 'decimal'} />;
}

interface DownPaymentFieldProps {
  label?: string;
  name?: string;
  price: number | null;
  value: string;
  mode: 'dollar' | 'percent';
  onValueChange: (value: string) => void;
  onModeChange: (mode: 'dollar' | 'percent', convertedValue: string) => void;
  maxPercent?: number;
}

export function DownPaymentField({
  label = 'Down payment',
  name = 'down',
  price,
  value,
  mode,
  onValueChange,
  onModeChange,
  maxPercent = 80,
}: DownPaymentFieldProps) {
  const id = `field-${name}`;
  const num = parseNum(value) ?? 0;
  const validPrice = price !== null && price > 0 ? price : 0;

  const sliderMax = mode === 'percent' ? maxPercent : Math.max(1000, Math.round((validPrice * maxPercent) / 100));
  const sliderStep = mode === 'percent' ? 0.5 : validPrice > 150000 ? 1000 : 250;
  const clamped = Math.min(sliderMax, Math.max(0, num));
  const pctFill = sliderMax > 0 ? (clamped / sliderMax) * 100 : 0;

  const counterpart =
    validPrice > 0
      ? mode === 'dollar'
        ? `${formatNumber((num / validPrice) * 100, 1)}% of price`
        : formatCurrency((validPrice * num) / 100, true)
      : undefined;

  const switchMode = (next: 'dollar' | 'percent') => {
    if (next === mode) return;
    if (validPrice <= 0) {
      onModeChange(next, next === 'percent' ? '20' : '0');
      return;
    }
    if (next === 'percent') {
      const pctVal = (num / validPrice) * 100;
      onModeChange('percent', String(Math.round(pctVal * 10) / 10));
    } else {
      const dollarVal = (validPrice * num) / 100;
      onModeChange('dollar', String(Math.round(dollarVal)));
    }
  };

  return (
    <div class="field">
      <div class="field-label-row">
        <label htmlFor={id}>{label}</label>
        <div class="mode-toggle" role="group" aria-label={`${label} unit`}>
          <button
            type="button"
            class={`mode-btn ${mode === 'dollar' ? 'active' : ''}`}
            aria-pressed={mode === 'dollar'}
            onClick={() => switchMode('dollar')}
          >
            $
          </button>
          <button
            type="button"
            class={`mode-btn ${mode === 'percent' ? 'active' : ''}`}
            aria-pressed={mode === 'percent'}
            onClick={() => switchMode('percent')}
          >
            %
          </button>
        </div>
      </div>
      <div class="field-control">
        {mode === 'dollar' && <span class="field-adornment" aria-hidden="true">$</span>}
        <input
          id={id}
          name={name}
          type="text"
          inputMode="decimal"
          value={value}
          onInput={(e) => onValueChange((e.currentTarget as HTMLInputElement).value)}
        />
        {mode === 'percent' && <span class="field-adornment" aria-hidden="true">%</span>}
      </div>
      <input
        type="range"
        class="field-slider"
        min={0}
        max={sliderMax}
        step={sliderStep}
        value={clamped}
        aria-label={`${label} slider`}
        style={{ '--slider-pct': `${pctFill.toFixed(2)}%` } as Record<string, string>}
        onInput={(e) => onValueChange((e.currentTarget as HTMLInputElement).value)}
      />
      {counterpart && <div class="field-help">{counterpart}</div>}
    </div>
  );
}

interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps extends BaseFieldProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
}

export function SelectField({ label, name, value, onChange, options, help }: SelectFieldProps) {
  const autoId = useId();
  const id = name ? `field-${name}` : autoId;

  return (
    <div class="field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange((e.currentTarget as HTMLSelectElement).value)}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {help && <div class="field-help">{help}</div>}
    </div>
  );
}

interface CheckboxFieldProps {
  label: string;
  name?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function CheckboxField({ label, name, checked, onChange }: CheckboxFieldProps) {
  const autoId = useId();
  const id = name ? `field-${name}` : autoId;
  return (
    <div class="field">
      <label class="checkbox-label" htmlFor={id}>
        <input
          id={id}
          name={name}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange((e.currentTarget as HTMLInputElement).checked)}
        />
        <span>{label}</span>
      </label>
    </div>
  );
}

interface TextAreaFieldProps extends BaseFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}

export function TextAreaField({ label, name, value, onChange, placeholder, rows = 3, help, error }: TextAreaFieldProps) {
  const autoId = useId();
  const id = name ? `field-${name}` : autoId;
  return (
    <div class="field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        name={name}
        value={value}
        placeholder={placeholder}
        rows={rows}
        onInput={(e) => onChange((e.currentTarget as HTMLTextAreaElement).value)}
      />
      {error && <div class="field-error" role="alert">{error}</div>}
      {!error && help && <div class="field-help">{help}</div>}
    </div>
  );
}

export function FieldRow({ children }: { children: JSX.Element | JSX.Element[] }) {
  return <div class="field-row">{children}</div>;
}
