import type { DomainServices } from '@/services';
import type { AssistantAction, AssistantMessage } from '@/types/entities';

/** The existing services a confirmed proposal runs through: the person's own session. */
export type ActionServices = Pick<DomainServices, 'serviceOrders' | 'appointments'>;

/** A proposal that arrived without what its call needs is never half-run. */
function missing(what: string): never {
  throw new Error(`The proposal has no ${what}.`);
}

/**
 * Runs a confirmed proposal through the same calls the screens use, so role gates, allowed
 * transitions and customer emails stay exactly as when it is done by hand. A refusal of the
 * endpoint is thrown as is.
 */
export async function executeAssistantAction(
  action: AssistantAction,
  { serviceOrders, appointments }: ActionServices
): Promise<void> {
  const { target, payload } = action;
  switch (action.kind) {
    case 'order_status':
      await serviceOrders.changeStatus(
        target.orderId ?? missing('order'),
        payload.status ?? missing('status')
      );
      return;
    case 'log_note':
      await serviceOrders.addLogNote(
        target.orderId ?? missing('order'),
        payload.text ?? missing('text')
      );
      return;
    case 'appointment_confirmation':
      await appointments.confirm(target.appointmentId ?? missing('appointment'), {
        scheduledAt: payload.scheduledAt ?? missing('time'),
        message: payload.message ?? null,
      });
      return;
    case 'appointment_decline':
      await appointments.decline(
        target.appointmentId ?? missing('appointment'),
        payload.message ?? null
      );
      return;
  }
}

/** What the card says once it has no buttons; null while it is still waiting for the person. */
export function actionStateLabel(action: AssistantAction): string | null {
  switch (action.status) {
    case 'pending':
      return null;
    case 'done':
      return 'Hecho';
    case 'dismissed':
      return 'Descartada';
    case 'failed':
      return action.error ?? 'No se pudo hacer.';
  }
}

/** The thread with one action swapped for what the API kept; everything else stays the same. */
export function replaceAction(
  messages: AssistantMessage[],
  messageId: string,
  next: AssistantAction
): AssistantMessage[] {
  return messages.map((message) =>
    message.id === messageId
      ? {
          ...message,
          actions: message.actions.map((action) => (action.id === next.id ? next : action)),
        }
      : message
  );
}
