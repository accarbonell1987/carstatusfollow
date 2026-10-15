import { describe, expect, it } from 'vitest';

import { legalDocuments, privacyDocument } from './content';
import { LEGAL_CONTACT_EMAIL } from './legal.constants';

import { getSectionText, routes } from '@/shared';

describe('legal content', () => {
  it('has one page per footer link, at the routes the footer points to', () => {
    expect(legalDocuments.map((document) => document.href)).toEqual([
      routes.legalTerms,
      routes.legalPrivacy,
      routes.legalCookies,
    ]);
  });

  it('gives every section a unique anchor within its page', () => {
    for (const document of legalDocuments) {
      const ids = document.sections.map((section) => section.id);
      expect(new Set(ids).size, document.title).toBe(ids.length);
    }
  });

  it('marks every page as a draft until the legal review approves it', () => {
    expect(legalDocuments.every((document) => document.isDraft)).toBe(true);
  });

  it('tells people where to write to exercise their rights', () => {
    const text = privacyDocument.sections.map(getSectionText).join(' ');

    expect(text).toContain(LEGAL_CONTACT_EMAIL);
    expect(text).toContain('7593/2025');
  });
});
