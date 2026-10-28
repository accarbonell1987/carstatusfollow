import { describe, expect, it } from 'vitest';

import { searchHelpTopics } from '../help.types';

import { helpTopics } from './index';

describe('help: Asistente del taller', () => {
  it('is found by what a worker would look up', () => {
    const results = searchHelpTopics(helpTopics, 'asistente conversaciones borres');
    const started = results.find((result) => result.topic.slug === 'getting-started');

    expect(started?.sections.map((section) => section.id)).toEqual(['shop-assistant']);
  });

  it('says it proposes changes and that nothing happens until Confirmar', () => {
    const section = helpTopics
      .find((topic) => topic.slug === 'getting-started')
      ?.sections.find((item) => item.id === 'shop-assistant');
    const text = JSON.stringify(section?.blocks);

    expect(text).not.toContain('No cambia nada');
    expect(text).toContain('no pasa nada hasta que toques Confirmar');
    expect(text).toContain('con tus permisos');
    expect(text).toContain('Los mails al cliente salen como cuando lo hacés vos');
  });
});
