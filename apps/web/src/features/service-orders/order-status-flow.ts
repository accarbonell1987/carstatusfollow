import { statusActions } from './service-orders.constants';
import type { ServiceOrderStatus } from './service-orders.types';

type StatusAction = (typeof statusActions)[ServiceOrderStatus][number];

/**
 * The step the order moves forward with, apart from the rest (the other path, reopening,
 * cancelling). The bottom bar on a phone shows the first and tucks the rest in a menu.
 */
export function splitStatusActions(status: ServiceOrderStatus): {
  primary: StatusAction | null;
  secondary: StatusAction[];
} {
  const actions = statusActions[status];
  const primary = actions.find((action) => !action.isDestructive) ?? null;
  return { primary, secondary: actions.filter((action) => action !== primary) };
}
