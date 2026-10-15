import type { LucideIcon } from 'lucide-react';

import { getSectionText, type HelpSection } from '@/shared';

/** One page of the help center: a subject a shop worker looks up, split into sections. */
export interface HelpTopic {
  /** The last part of the URL: stable, English, kebab-case. */
  slug: string;
  title: string;
  /** One line on the index card. */
  summary: string;
  icon: LucideIcon;
  sections: HelpSection[];
}

/** A topic that matched a search, with the sections that mention it. */
export interface HelpSearchResult {
  topic: HelpTopic;
  sections: HelpSection[];
}

/** Lower case and without accents, so "credito" finds "crédito" and "ACEPTA" finds "acepta". */
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase();
}

/**
 * Topics whose title, summary or sections hold every word typed, in any order. A topic that
 * matches by title or summary lists no sections: the whole topic is the answer.
 */
export function searchHelpTopics(topics: HelpTopic[], query: string): HelpSearchResult[] {
  const words = normalizeForSearch(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return topics.map((topic) => ({ topic, sections: [] }));
  }
  const containsEveryWord = (text: string) => {
    const normalized = normalizeForSearch(text);
    return words.every((word) => normalized.includes(word));
  };

  return topics.flatMap((topic) => {
    if (containsEveryWord(`${topic.title} ${topic.summary}`)) {
      return [{ topic, sections: [] }];
    }
    const sections = topic.sections.filter((section) => containsEveryWord(getSectionText(section)));
    return sections.length > 0 ? [{ topic, sections }] : [];
  });
}

export function findHelpTopic(topics: HelpTopic[], slug: string): HelpTopic | null {
  return topics.find((topic) => topic.slug === slug) ?? null;
}
