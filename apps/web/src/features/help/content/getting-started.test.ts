import { describe, expect, it } from 'vitest';

import { searchHelpTopics } from '../help.types';

import { helpTopics } from './index';

describe('help: Asistente del taller', () => {
  it('is found by what a worker would look up', () => {
    const results = searchHelpTopics(helpTopics, 'asistente conversaciones borres');
    const started = results.find((result) => result.topic.slug === 'getting-started');

    expect(started?.sections.map((section) => section.id)).toEqual(['shop-assistant']);
  });
});
