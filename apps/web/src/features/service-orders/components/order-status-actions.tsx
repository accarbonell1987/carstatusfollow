import { Button } from '@core/ui';

import { statusActions } from '../service-orders.constants';
import type { ServiceOrderStatus } from '../service-orders.types';

interface OrderStatusActionsProps {
  status: ServiceOrderStatus;
  isSaving: boolean;
  onChange: (status: ServiceOrderStatus) => void;
  /**
   * `main` leaves out the negative steps and `destructive` shows only them, small, for the
   * row of secondary links under the main buttons. All of them by default.
   */
  part?: 'all' | 'main' | 'destructive' | undefined;
}

/**
 * One button per status the order may move to next. Like every form in the app, the
 * negative step (cancel the order) goes on the left and the main next step on the right.
 * On a phone they stack at full width with the main step on top.
 */
export function OrderStatusActions({
  status,
  isSaving,
  onChange,
  part = 'all',
}: OrderStatusActionsProps) {
  const actions = statusActions[status].filter(
    (action) =>
      part === 'all' || (part === 'destructive' ? action.isDestructive : !action.isDestructive)
  );
  if (actions.length === 0) {
    return null;
  }

  const mainStatus = actions.find((action) => !action.isDestructive)?.status;
  const ordered = [
    ...actions.filter((action) => action.isDestructive),
    ...actions.filter((action) => !action.isDestructive).reverse(),
  ];

  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap">
      {ordered.map((action) => (
        <Button
          key={action.status}
          variant={
            action.isDestructive
              ? 'ghost-destructive'
              : action.status === mainStatus
                ? 'default'
                : 'outline'
          }
          size={part === 'destructive' ? 'sm' : 'default'}
          disabled={isSaving}
          onClick={() => {
            onChange(action.status);
          }}
        >
          <action.icon />
          {action.label}
        </Button>
      ))}
    </div>
  );
}
