import { beforeEach, describe, expect, it } from 'vitest';

import { NomenclatorService } from '../../services/nomenclator.service.js';
import { createTestApp } from '../../test-support/create-test-app.js';

describe('nomenclator routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let service: NomenclatorService;

  beforeEach(async () => {
    testApp = await createTestApp();
    service = new NomenclatorService(testApp.nomenclatorRepository);
    await service.importDefaults();
  });

  it('lists every group without a session, with a short cache', async () => {
    const response = await testApp.app.request('/api/nomenclators');
    const body = (await response.json()) as {
      data: { group: string; entries: { value: string; code: string; text: string }[] }[];
    };

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300');
    expect(body.data.map((group) => group.group)).toEqual(['ETA', 'ORD', 'RPR', 'TUR', 'VEN']);
    expect(body.data.find((group) => group.group === 'ORD')?.entries[0]).toEqual({
      value: 'REC',
      code: 'received',
      text: 'RECIBIDA',
    });
  });

  it('keeps a text edited in the table when the defaults are added again', async () => {
    const row = testApp.nomenclatorRepository.rows.find(
      (entry) => entry.group === 'ORD' && entry.code === 'received'
    );
    if (row) {
      row.text = 'INGRESADA';
    }

    expect(await service.importDefaults()).toBe(0);
    const response = await testApp.app.request('/api/nomenclators');
    const body = (await response.json()) as {
      data: { group: string; entries: { text: string }[] }[];
    };
    expect(body.data.find((group) => group.group === 'ORD')?.entries[0]?.text).toBe('INGRESADA');
  });
});
