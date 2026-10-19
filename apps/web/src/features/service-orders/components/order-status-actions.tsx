import { Button } from '@core/ui';

import { statusActions } from '../service-orders.constants';
import type { ServiceOrderStatus } from '../service-orders.types';

interface OrderStatusActionsProps {
  status: ServiceOrderStatus;
  isSaving: boolean;
  onChange: (status: ServiceOrderStatus) => void;
}

/**
 * One button per status the order may move to next. Like every form in the app, the
 * negative step (cancel the order) goes on the left and the main next step on the right.
 * On a phone they stack at full width with the main step on top.
 */
export function OrderStatusActions({ status, isSaving, onChange }: OrderStatusActionsProps) {
  const actions = statusActions[status];
  if (actions.length === 0) {
    return null;
  }

  const mainStatus = actions[0]?.status;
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
              ? 'outline'
              : action.status === mainStatus
                ? 'default'
                : 'secondary'
          }
          className={action.isDestructive ? 'text-destructive' : undefined}
          disabled={isSaving}
          onClick={() => {
            onChange(action.status);
          }}
        >
          {action.label}
        </Button>
      ))}
    </div>
  );
}
