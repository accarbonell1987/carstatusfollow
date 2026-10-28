/**
 * The CarStatus plans as the staff sees them: which plan opens each module. Mirrors the
 * plans configured in Corehub (Básico, Taller, Pro); the API is what enforces them.
 */
import type { PlanAllowance, PlanModule } from '@/types/entities';

/** The smallest plan that includes the module. */
export const planModuleRequiredPlans: Record<PlanModule, string> = {
  workshop: 'Básico',
  portal: 'Taller',
  maintenance: 'Taller',
  repairs: 'Pro',
};

export const planModuleLabels: Record<PlanModule, string> = {
  workshop: 'El taller',
  portal: 'El portal del cliente y los turnos',
  maintenance: 'El mantenimiento y los recordatorios',
  repairs: 'Las reparaciones por etapas',
};

/** The share of a monthly cap from which the shop is warned it is running out. */
export const PLAN_WARNING_SHARE = 0.8;

/** ok, running out (from 80 %), or spent: nothing new opens until the month starts over. */
export type AllowanceState = 'ok' | 'running_out' | 'spent';

export function allowanceStateOf({ used, limit }: PlanAllowance): AllowanceState {
  if (limit === null) {
    return 'ok';
  }
  if (used >= limit) {
    return 'spent';
  }
  return used >= limit * PLAN_WARNING_SHARE ? 'running_out' : 'ok';
}
