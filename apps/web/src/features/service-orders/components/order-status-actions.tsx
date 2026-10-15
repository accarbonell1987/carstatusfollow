import { Button } from '@core/ui';

import { statusActions } from '../service-orders.constants';
import type { ServiceOrderStatus } from '../service-orders.types';

interface OrderStatusActionsProps {
  status: ServiceOrderStatus;
  isSaving: boolean;
  onChange: (status: ServiceOrderStatus) => void;
}

/** One button per status the order may move to next. */
export function OrderStatusActions({ status, isSaving, onChange }: OrderStatusActionsProps) {
  const actions = statusActions[status];
  if (actions.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action, index) => (
        <Button
          key={action.status}
          variant={action.isDestructive ? 'outline' : index === 0 ? 'default' : 'secondary'}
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
