import { describe, expect, it } from 'vitest';

import { parseMessageActions, parseMessageLinks } from './assistant-conversation.js';

describe('parseMessageLinks', () => {
  it('reads the links an answer was stored with', () => {
    const links = [
      { kind: 'order', id: 'o1', label: 'Orden 12' },
      { kind: 'vehicle', id: 'v1', label: 'ABC123' },
      { kind: 'customer', id: 'c1', label: 'Ana' },
    ];

    expect(parseMessageLinks(links)).toEqual(links);
  });

  it('gives an empty list when there is nothing usable stored', () => {
    expect(parseMessageLinks(null)).toEqual([]);
    expect(parseMessageLinks('nope')).toEqual([]);
    expect(parseMessageLinks({ kind: 'order', id: 'o1', label: 'x' })).toEqual([]);
  });

  it('drops the entries that are not a link', () => {
    const valid = { kind: 'order', id: 'o1', label: 'Orden 12' };

    expect(
      parseMessageLinks([
        valid,
        { kind: 'invoice', id: 'i1', label: 'Factura' },
        { kind: 'order', id: 5, label: 'bad id' },
        { kind: 'order', id: 'o2' },
        null,
        'order',
      ])
    ).toEqual([valid]);
  });
});

describe('parseMessageActions', () => {
  const status = {
    id: 'a1',
    kind: 'order_status',
    status: 'pending',
    summary: 'Pasar la orden #8 a En trabajo',
    detail: 'Se le avisa por mail al cliente si tiene avisos activos.',
    target: { orderId: 'o8', orderNumber: 8 },
    payload: { status: 'in_progress' },
    error: null,
  };
  const note = {
    id: 'a2',
    kind: 'log_note',
    status: 'done',
    summary: 'Anotar en la bitácora de la orden #8',
    detail: null,
    target: { orderId: 'o8', orderNumber: 8 },
    payload: { text: 'Llamó el cliente' },
    error: null,
  };
  const confirmation = {
    id: 'a3',
    kind: 'appointment_confirmation',
    status: 'failed',
    summary: 'Confirmar el turno',
    detail: null,
    target: { appointmentId: 'ap1' },
    payload: { scheduledAt: '2026-11-03T13:00:00.000Z', message: null },
    error: 'El turno ya no está pendiente.',
  };
  const decline = {
    id: 'a4',
    kind: 'appointment_decline',
    status: 'dismissed',
    summary: 'Rechazar el turno',
    detail: null,
    target: { appointmentId: 'ap1' },
    payload: { message: 'No hay lugar esa semana' },
    error: null,
  };

  it('reads the actions a message was stored with', () => {
    expect(parseMessageActions([status, note, confirmation, decline])).toEqual([
      status,
      note,
      confirmation,
      decline,
    ]);
  });

  it('gives an empty list when there is nothing usable stored', () => {
    expect(parseMessageActions(null)).toEqual([]);
    expect(parseMessageActions('nope')).toEqual([]);
    expect(parseMessageActions(status)).toEqual([]);
  });

  it('drops the entries that are not a valid action, keeping the valid ones', () => {
    expect(
      parseMessageActions([
        status,
        null,
        'order_status',
        { ...status, id: '' },
        { ...status, kind: 'delete_order' },
        { ...status, status: 'running' },
        { ...status, summary: 5 },
        { ...status, error: 3 },
        { ...status, target: {} },
        { ...status, payload: { status: 'exploded' } },
        { ...note, payload: { text: '' } },
        { ...confirmation, payload: { scheduledAt: 'mañana' } },
        { ...decline, target: { orderId: 'o8' } },
        decline,
      ])
    ).toEqual([status, decline]);
  });

  it('keeps only the fields of the contract', () => {
    const [read] = parseMessageActions([
      { ...status, extra: 'x', target: { orderId: 'o8', orderNumber: 8, shopId: 'other' } },
    ]);

    expect(read).toEqual(status);
  });
});
