export interface MetricItem {
  label: string;
  value: string;
}

export function PrimaryResult({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div class="primary-result">
      <div class="primary-label">{label}</div>
      <div class="primary-value" data-testid="primary-result">
        {value}
      </div>
      {sub && <div class="primary-sub">{sub}</div>}
    </div>
  );
}

export function MetricsGrid({
  items,
  title = 'Summary',
}: {
  items: MetricItem[];
  title?: string;
}) {
  return (
    <div class="metrics-card">
      {title && <div class="metrics-card-title">{title}</div>}
      <div class="metrics-grid metrics-rows">
        {items.map((item) => (
          <div key={item.label} class="metric-row">
            <div class="metric-label">{item.label}</div>
            <div class="metric-value">{item.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ message = 'Enter valid values to see results.' }: { message?: string }) {
  return (
    <div class="empty-state" data-testid="primary-result">
      {message}
    </div>
  );
}
