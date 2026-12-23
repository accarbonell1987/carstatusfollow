import { getRoleFromClaims, type IamClaims, type MembershipRole } from '../domain/auth.js';
import type { DashboardSummary } from '../domain/dashboard.js';
import { toHomeItems, type HomeMetric, type HomeSummary } from '../domain/home-summary.js';
import { getPlanModules, type PlanModule } from '../domain/plan.js';
import { NotFoundError } from '../errors.js';
import { formatMoney } from '../lib/money.js';
import type { ShopRepository } from '../repositories/shops/index.js';

import type { DashboardService } from './dashboard.service.js';

/** Who is looking at the hub's home, as the IAM knows them. */
export interface HomeSummarySubject extends Pick<
  IamClaims,
  'tenantId' | 'tenantRole' | 'productRoles'
> {
  /** The IAM's module ids this person can open. */
  moduleIds: string[];
}

export interface HomeSummaryDependencies {
  dashboard: Pick<DashboardService, 'getSummary'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  tenants: { findShopByTenant: (tenantId: string) => Promise<{ id: string } | null> };
}

function buildMetrics(
  { counts, stats }: DashboardSummary,
  modules: readonly PlanModule[],
  currency: string
): HomeMetric[] {
  const metrics: HomeMetric[] = [
    {
      key: 'open-orders',
      label: 'Órdenes abiertas',
      value: counts.openOrders,
      detail: `${String(counts.inProgressOrders)} en curso`,
      path: '/orders',
    },
    {
      key: 'waiting-parts',
      label: 'Esperan repuestos',
      value: counts.waitingPartsOrders,
      path: '/orders/board',
    },
    {
      key: 'ready',
      label: 'Listas para entregar',
      value: counts.readyForDeliveryOrders,
      needsAttention: counts.readyForDeliveryOrders > 0,
      path: '/orders/board',
    },
  ];
  if (modules.includes('portal')) {
    metrics.push({
      key: 'appointments',
      label: 'Turnos de hoy',
      value: counts.todayAppointments,
      detail: `${String(counts.pendingRequests)} por confirmar`,
      needsAttention: counts.pendingRequests > 0,
      path: '/appointments',
    });
  }
  if (stats.maintenance !== null) {
    metrics.push({
      key: 'maintenance',
      label: 'Para llamar hoy',
      value: stats.maintenance.overdue + stats.maintenance.due,
      detail: 'Services vencidos o por vencer',
      path: '/maintenance',
    });
  }
  // The dashboard leaves revenue out for everyone but the owner.
  const thisWeek = stats.weeks.at(-1);
  if (thisWeek !== undefined && thisWeek.revenue !== null) {
    metrics.push({
      key: 'week-revenue',
      label: 'Entregado esta semana',
      value: formatMoney(thisWeek.revenue, currency),
      detail: thisWeek.delivered === 1 ? '1 orden' : `${String(thisWeek.delivered)} órdenes`,
    });
  }
  return metrics;
}

function buildShortcuts(
  role: MembershipRole,
  modules: readonly PlanModule[]
): HomeSummary['shortcuts'] {
  return [
    { label: 'Nueva recepción', path: '/orders/new' },
    { label: 'Tablero', path: '/orders/board' },
    ...(modules.includes('portal') ? [{ label: 'Turnos', path: '/appointments' }] : []),
    ...(modules.includes('maintenance') ? [{ label: 'Mantenimiento', path: '/maintenance' }] : []),
    ...(modules.includes('repairs') ? [{ label: 'Reparaciones', path: '/repairs' }] : []),
    ...(role === 'owner' ? [{ label: 'Configuración', path: '/settings' }] : []),
  ];
}

/** What CarStatus tells Corehub's home: the person's own dashboard, in a few lines. */
export class HomeSummaryService {
  constructor(private readonly dependencies: HomeSummaryDependencies) {}

  /** NotFoundError for a tenant whose people never opened CarStatus: it has no shop yet. */
  async getSummary({ moduleIds, ...claims }: HomeSummarySubject): Promise<HomeSummary> {
    const { dashboard, shops, tenants } = this.dependencies;
    const shop = await tenants.findShopByTenant(claims.tenantId);
    const profile = shop && (await shops.findProfile(shop.id));
    if (!profile) {
      throw new NotFoundError('Shop for tenant', claims.tenantId);
    }
    const role = getRoleFromClaims(claims);
    const modules = getPlanModules(moduleIds);
    const summary = await dashboard.getSummary(shop.id, role, modules);
    return {
      metrics: buildMetrics(summary, modules, profile.currency),
      items: toHomeItems(summary.attention),
      shortcuts: buildShortcuts(role, modules),
    };
  }
}
