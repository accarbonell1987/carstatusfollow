import { describe, expect, it } from 'vitest';

import { helpTopics } from './content';
import { findHelpTopic, normalizeForSearch, searchHelpTopics } from './help.types';

describe('normalizeForSearch', () => {
  it('drops accents and case', () => {
    expect(normalizeForSearch('Órdenes de SERVICIO')).toBe('ordenes de servicio');
  });
});

describe('searchHelpTopics', () => {
  it('lists every topic for an empty search', () => {
    expect(searchHelpTopics(helpTopics, '  ')).toHaveLength(helpTopics.length);
  });

  it('matches a topic by its title without listing sections', () => {
    const results = searchHelpTopics(helpTopics, 'turnos');
    const appointments = results.find((result) => result.topic.slug === 'appointments');

    expect(appointments?.sections).toEqual([]);
  });

  it('finds sections by words in any order and without accents', () => {
    const results = searchHelpTopics(helpTopics, 'contrasena olvide');
    const faq = results.find((result) => result.topic.slug === 'faq');

    expect(faq?.sections.map((section) => section.id)).toContain('forgot-password');
  });

  it('finds how to complete the diagnosis with the assistant', () => {
    const results = searchHelpTopics(helpTopics, 'completar ia diagnostico aplicar');
    const orders = results.find((result) => result.topic.slug === 'service-orders');

    expect(orders?.sections.map((section) => section.id)).toEqual(['diagnosis-assistant']);
  });

  it('finds nothing for words no section holds', () => {
    expect(searchHelpTopics(helpTopics, 'helicóptero')).toEqual([]);
  });
});

describe('findHelpTopic', () => {
  it('finds a topic by slug and returns null for an unknown one', () => {
    expect(findHelpTopic(helpTopics, 'faq')?.title).toBe('Preguntas frecuentes');
    expect(findHelpTopic(helpTopics, 'nope')).toBeNull();
  });
});

describe('help content', () => {
  it('keeps slugs unique and section anchors unique within each topic', () => {
    const slugs = helpTopics.map((topic) => topic.slug);
    expect(new Set(slugs).size).toBe(slugs.length);

    for (const topic of helpTopics) {
      const ids = topic.sections.map((section) => section.id);
      expect(new Set(ids).size, topic.slug).toBe(ids.length);
    }
  });

  it('only links to help topics that exist', () => {
    const links = helpTopics.flatMap((topic) =>
      topic.sections.flatMap((section) => section.links ?? [])
    );
    const helpLinks = links.filter((link) => link.href.startsWith('/help/'));

    for (const link of helpLinks) {
      const [slug] = link.href.slice('/help/'.length).split('#');
      expect(findHelpTopic(helpTopics, slug ?? ''), link.href).not.toBeNull();
    }
  });
});
