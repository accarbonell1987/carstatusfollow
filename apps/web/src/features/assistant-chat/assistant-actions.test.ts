import { describe, expect, it, vi } from 'vitest';

import {
  actionStateLabel,
  executeAssistantAction,
  replaceAction,
  type ActionServices,
} from './assistant-actions';

import type { AssistantAction, AssistantMessage } from '@/types/entities';

const action = (overrides: Partial<AssistantAction>): AssistantAction => ({
  id: 'a-1',
  kind: 'order_status',
  status: 'pending',
  summary: 'Pasar la orden #8 a En trabajo',
  detail: null,
  target: { orderId: 'o-8', orderNumber: 8 },
  payload: { status: 'in_progress' },
  error: null,
  ...overrides,
});

function setUp() {
  const services = {
    serviceOrders: {
      changeStatus: vi.fn().mockResolvedValue({}),
      addLogNote: vi.fn().mockResolvedValue({}),
    },
    appointments: {
      confirm: vi.fn().mockResolvedValue({}),
      decline: vi.fn().mockResolvedValue({}),
    },
  };
  return {
    services,
    run: (a: AssistantAction) => executeAssistantAction(a, services as unknown as ActionServices),
  };
}

describe('executeAssistantAction', () => {
  it('changes the status of the order through the order service', async () => {
    const { services, run } = setUp();

    await run(action({}));

    expect(services.serviceOrders.changeStatus).toHaveBeenCalledWith('o-8', 'in_progress');
  });

  it('adds the note to the order log', async () => {
    const { services, run } = setUp();

    await run(action({ kind: 'log_note', payload: { text: 'Cliente avisado por teléfono.' } }));

    expect(services.serviceOrders.addLogNote).toHaveBeenCalledWith(
      'o-8',
      'Cliente avisado por teléfono.'
    );
  });

  it('confirms the appointment at the proposed time with the proposed message', async () => {
    const { services, run } = setUp();

    await run(
      action({
        kind: 'appointment_confirmation',
        target: { appointmentId: 'ap-1' },
        payload: { scheduledAt: '2026-11-02T13:00:00.000Z', message: 'Los esperamos.' },
      })
    );

    expect(services.appointments.confirm).toHaveBeenCalledWith('ap-1', {
      scheduledAt: '2026-11-02T13:00:00.000Z',
      message: 'Los esperamos.',
    });
  });

  it('confirms with no message when the proposal has none', async () => {
    const { services, run } = setUp();

    await run(
      action({
        kind: 'appointment_confirmation',
        target: { appointmentId: 'ap-1' },
        payload: { scheduledAt: '2026-11-02T13:00:00.000Z' },
      })
    );

    expect(services.appointments.confirm).toHaveBeenCalledWith('ap-1', {
      scheduledAt: '2026-11-02T13:00:00.000Z',
      message: null,
    });
  });

  it('declines the appointment with the message, or none', async () => {
    const { services, run } = setUp();

    await run(
      action({
        kind: 'appointment_decline',
        target: { appointmentId: 'ap-1' },
        payload: { message: 'Ese día no atendemos.' },
      })
    );
    await run(
      action({ kind: 'appointment_decline', target: { appointmentId: 'ap-2' }, payload: {} })
    );

    expect(services.appointments.decline).toHaveBeenNthCalledWith(
      1,
      'ap-1',
      'Ese día no atendemos.'
    );
    expect(services.appointments.decline).toHaveBeenNthCalledWith(2, 'ap-2', null);
  });

  it('runs nothing when the proposal lacks what the call needs', async () => {
    const { services, run } = setUp();

    await expect(run(action({ target: {} }))).rejects.toThrow();
    await expect(run(action({ payload: {} }))).rejects.toThrow();
    await expect(
      run(
        action({ kind: 'appointment_confirmation', target: { appointmentId: 'ap-1' }, payload: {} })
      )
    ).rejects.toThrow();

    expect(services.serviceOrders.changeStatus).not.toHaveBeenCalled();
    expect(services.appointments.confirm).not.toHaveBeenCalled();
  });

  it('lets the refusal of the endpoint through, for the card to show', async () => {
    const { services, run } = setUp();
    services.serviceOrders.changeStatus.mockRejectedValue(new Error('refused'));

    await expect(run(action({}))).rejects.toThrow('refused');
  });
});

describe('actionStateLabel', () => {
  it('says what became of a card that is no longer pending', () => {
    expect(actionStateLabel(action({ status: 'done' }))).toBe('Hecho');
    expect(actionStateLabel(action({ status: 'dismissed' }))).toBe('Descartada');
    expect(
      actionStateLabel(action({ status: 'failed', error: 'No se pudo pasar a En trabajo.' }))
    ).toBe('No se pudo pasar a En trabajo.');
  });

  it('has a fallback for a failure that kept no text, and nothing for a pending card', () => {
    expect(actionStateLabel(action({ status: 'failed', error: null }))).toBe('No se pudo hacer.');
    expect(actionStateLabel(action({ status: 'pending' }))).toBeNull();
  });
});

describe('replaceAction', () => {
  const message = (id: string, actions: AssistantAction[]): AssistantMessage => ({
    id,
    role: 'assistant',
    content: 'x',
    links: [],
    actions,
    createdAt: '2026-10-28T12:00:00.000Z',
  });

  it('swaps only that action of that message', () => {
    const other = action({ id: 'a-2' });
    const thread = [message('m-1', [action({}), other]), message('m-2', [action({})])];

    const next = replaceAction(thread, 'm-1', action({ status: 'done' }));

    expect(next[0]?.actions.map((item) => item.status)).toEqual(['done', 'pending']);
    expect(next[0]?.actions[1]).toBe(other);
    expect(next[1]).toBe(thread[1]);
  });
});
