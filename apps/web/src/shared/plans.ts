/**
 * The CarStatus plans as the staff sees them: which plan opens each module. Mirrors the
 * plans configured in Corehub (Básico, Taller, Pro); the API is what enforces them.
 */
import type { PlanModule } from '@/types/entities';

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
