import type { DashboardSummary } from './dashboard.js';

/**
 * What CarStatus shows of itself on Corehub's home, for one person. The IAM asks for it on
 * `GET /api/internal/home-summary` and checks this shape: at most six of each, and every
 * `path` a page of the web app.
 */
export interface HomeSummary {
  metrics: HomeMetric[];
  /** What waits for this person, most urgent first. */
  items: HomeItem[];
  shortcuts: { label: string; path: string }[];
}

export interface HomeMetric {
  key: string;
  label: string;
  value: string | number;
  detail?: string | undefined;
  /** Something there waits for someone. */
  needsAttention?: boolean | undefined;
  path?: string | undefined;
}

export interface HomeItem {
  id: string;
  title: string;
  detail?: string | undefined;
  path?: string | undefined;
}

type Attention = DashboardSummary['attention'][number];

/** Old open orders are not on the list: without a problem, they are just work in progress. */
const ATTENTION_REASONS: Partial<Record<Attention['reason'], string>> = {
  overdue_repair: 'Pasó la fecha estimada',
  paused_repair: 'Reparación en pausa',
  waiting_parts: 'Espera repuestos',
  pending_request: 'Pidió turno, falta confirmar',
};

const MAX_ITEMS = 5;

function pathOf({ kind, id }: Attention): string {
  const page = encodeURIComponent(id);
  switch (kind) {
    case 'order':
      return `/orders/${page}`;
    case 'repair':
      return `/repairs/${page}`;
    case 'appointment':
      return '/appointments';
  }
}

function titleOf({ kind, title, vehicle }: Attention): string {
  const car = [vehicle.make, vehicle.model, vehicle.plate].filter(Boolean).join(' ');
  switch (kind) {
    case 'order':
      return `Orden ${title} · ${car}`;
    case 'repair':
      return `${title} · ${car}`;
    case 'appointment':
      return `Turno · ${car}`;
  }
}

export function toHomeItems(attention: readonly Attention[]): HomeItem[] {
  return attention
    .flatMap((entry) => {
      const reason = ATTENTION_REASONS[entry.reason];
      return reason === undefined
        ? []
        : [
            {
              id: `${entry.kind}-${entry.id}`,
              // The IAM caps titles at 160; a repair's title is free text.
              title: titleOf(entry).slice(0, 160),
              detail: `${reason} · ${entry.customer.name}`.slice(0, 200),
              path: pathOf(entry),
            },
          ];
    })
    .slice(0, MAX_ITEMS);
}
