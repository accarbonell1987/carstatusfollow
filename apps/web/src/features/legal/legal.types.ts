import type { HelpSection } from '@/shared';

/**
 * One legal page. Written as the same typed sections as the help center, so it reuses its
 * renderer and needs no MDX; replacing the text after the legal review is a data change.
 */
export interface LegalDocument {
  href: string;
  title: string;
  /** One line under the title: what the page is about, in plain words. */
  summary: string;
  /** Shown as written ("15 de octubre de 2026"): a date string would shift with the time zone. */
  updatedOn: string;
  /** Until a lawyer approves the text, the page says so at the top. */
  isDraft: boolean;
  sections: HelpSection[];
}
