import { Alert, AlertDescription } from '@core/ui';
import { TriangleAlertIcon } from 'lucide-react';
import Link from 'next/link';

import { LEGAL_DRAFT_NOTICE } from '../legal.constants';
import type { LegalDocument } from '../legal.types';

import { HelpArticle } from '@/shared/components';

interface LegalDocumentViewProps {
  document: LegalDocument;
  /** The other legal pages, linked at the end so one can move between them. */
  related: LegalDocument[];
}

/** One legal page: title, draft notice and date, then its sections. Pure: content in, JSX out. */
export function LegalDocumentView({ document, related }: LegalDocumentViewProps) {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          {document.title}
        </h1>
        <p className="text-muted-foreground text-sm">{document.summary}</p>
        <p className="text-muted-foreground text-xs">Última actualización: {document.updatedOn}</p>
      </header>
      {document.isDraft ? (
        <Alert>
          <TriangleAlertIcon />
          <AlertDescription>
            <span>
              <strong className="text-foreground">{LEGAL_DRAFT_NOTICE}.</strong> El texto puede
              cambiar después de esa revisión.
            </span>
          </AlertDescription>
        </Alert>
      ) : null}
      <HelpArticle sections={document.sections} />
      {related.length > 0 ? (
        <nav aria-label="Otras páginas legales" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <span className="text-muted-foreground">Ver también:</span>
          {related.map((item) => (
            <Link key={item.href} href={item.href} className="text-primary hover:underline">
              {item.title}
            </Link>
          ))}
        </nav>
      ) : null}
    </article>
  );
}
