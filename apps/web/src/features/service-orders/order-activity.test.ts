import { describe, expect, it } from 'vitest';

import { buildActivity, getNotifyBlockReason } from './order-activity';

import type {
  CustomerNotice,
  Photo,
  ServiceOrderIntake,
  ServiceOrderStatusChange,
} from '@/types/entities';

const change = (
  from: ServiceOrderStatusChange['from'],
  to: ServiceOrderStatusChange['to'],
  at: string,
  by: string | null = 'Ana'
): ServiceOrderStatusChange => ({
  from,
  to,
  at,
  changedBy: by ? { id: 'u1', name: by } : null,
});

const photo = (id: string, slot: Photo['slot'], createdAt: string): Photo => ({
  id,
  contentType: 'image/jpeg',
  sizeBytes: 1,
  caption: null,
  isCover: false,
  slot,
  url: 'x',
  thumbnailUrl: null,
  createdAt,
});

const notice = (overrides: Partial<CustomerNotice>): CustomerNotice => ({
  id: 'n1',
  status: 'finished',
  trigger: 'manual',
  recipient: 'ana@example.com',
  sentBy: { id: 'u2', name: 'Luis' },
  createdAt: '2026-10-22T12:00:00.000Z',
  ...overrides,
});

const intake = (overrides: Partial<ServiceOrderIntake> = {}): ServiceOrderIntake => ({
  fuelLevel: null,
  priorDamage: null,
  damageZones: [],
  belongings: null,
  warningLights: [],
  observations: null,
  transcript: null,
  source: 'manual',
  updatedBy: { id: 'u3', name: 'Marta' },
  updatedAt: '2026-10-22T09:30:00.000Z',
  ...overrides,
});

const none = { history: [], photos: [], notices: [], intake: null };

describe('buildActivity', () => {
  it('merges every source, newest first, each with its text, who and when', () => {
    const entries = buildActivity({
      history: [
        change(null, 'received', '2026-10-22T09:00:00.000Z'),
        change('received', 'in_progress', '2026-10-22T11:00:00.000Z'),
      ],
      photos: [photo('p1', 'front', '2026-10-22T10:00:00.000Z')],
      notices: [notice({})],
      intake: intake(),
    });

    expect(entries.map((entry) => entry.kind)).toEqual([
      'notice',
      'status',
      'photo',
      'intake',
      'status',
    ]);
    expect(entries.map((entry) => entry.text)).toEqual([
      'Aviso de Lista para entregar a ana@example.com',
      'Pasó a En trabajo',
      'Foto agregada: Frente',
      'Se actualizó la recepción',
      'Se abrió la orden',
    ]);
    expect(entries.map((entry) => entry.who)).toEqual(['Luis', 'Ana', null, 'Marta', 'Ana']);
    expect(entries[0]?.at).toBe('2026-10-22T12:00:00.000Z');
  });

  it('says who sent an automatic notice and words a photo without a slot', () => {
    const entries = buildActivity({
      ...none,
      photos: [photo('p2', null, '2026-10-22T10:00:00.000Z')],
      notices: [notice({ trigger: 'auto', sentBy: null })],
    });

    expect(entries.find((entry) => entry.kind === 'notice')?.who).toBe('Automático');
    expect(entries.find((entry) => entry.kind === 'photo')?.text).toBe('Foto agregada');
  });

  it('has nothing to say for an order with no events', () => {
    expect(buildActivity(none)).toEqual([]);
  });

  it('keeps a stable order for events at the same moment', () => {
    const at = '2026-10-22T10:00:00.000Z';
    const entries = buildActivity({
      ...none,
      photos: [photo('a', 'front', at), photo('b', 'rear', at)],
    });
    expect(entries.map((entry) => entry.id)).toEqual(['photo-a', 'photo-b']);
  });
});

describe('getNotifyBlockReason', () => {
  const base = { canWrite: true, isEditable: true, hasEmail: true };

  it('is free to switch when the person may, the order is open and the customer has a mail', () => {
    expect(getNotifyBlockReason(base)).toBeNull();
    expect(getNotifyBlockReason({ ...base, hasEmail: undefined })).toBeNull();
  });

  it('says why it is locked, the permission first', () => {
    expect(getNotifyBlockReason({ ...base, canWrite: false, isEditable: false })).toBe(
      'Sin permiso'
    );
    expect(getNotifyBlockReason({ ...base, isEditable: false })).toBe('La orden ya está terminada');
    expect(getNotifyBlockReason({ ...base, hasEmail: false })).toBe('Falta su mail');
  });
});
