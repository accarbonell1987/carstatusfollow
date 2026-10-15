/**
 * The shape of help content, shared by the staff help center and the customer portal's help
 * page. Content is plain typed data, not MDX: it is cheap to search and needs no new tooling.
 */

/** A pointer to the screen a passage talks about. */
export interface HelpLink {
  href: string;
  label: string;
}

/** One piece of a section. Text may wrap screen and button names in **double asterisks**. */
export type HelpBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'steps'; items: string[] }
  | { kind: 'list'; items: string[] }
  | { kind: 'terms'; items: { term: string; description: string }[] }
  | { kind: 'tip'; text: string }
  | { kind: 'warning'; text: string };

export interface HelpSection {
  /** The anchor in the URL: stable, English, kebab-case. */
  id: string;
  title: string;
  /** Who may do what the section describes, when not everybody can. */
  audience?: string | undefined;
  blocks: HelpBlock[];
  links?: HelpLink[] | undefined;
}

export interface EmphasisPart {
  text: string;
  isStrong: boolean;
}

/** "Tocá **Guardar**" → plain and strong parts, so button names stand out without markup. */
export function splitEmphasis(text: string): EmphasisPart[] {
  return text
    .split(/\*\*(.+?)\*\*/)
    .map((part, index) => ({ text: part, isStrong: index % 2 === 1 }))
    .filter((part) => part.text !== '');
}

/** Every word a section shows, without the emphasis marks; what a search looks through. */
export function getSectionText(section: HelpSection): string {
  const texts = section.blocks.flatMap((block) => {
    switch (block.kind) {
      case 'paragraph':
      case 'tip':
      case 'warning':
        return [block.text];
      case 'steps':
      case 'list':
        return block.items;
      case 'terms':
        return block.items.flatMap((item) => [item.term, item.description]);
    }
  });
  return [section.title, section.audience ?? '', ...texts].join(' ').replace(/\*\*/g, '');
}
