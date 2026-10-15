import { LegalDocumentView } from './components';
import { cookiesDocument, legalDocuments, privacyDocument, termsDocument } from './content';
import type { LegalDocument } from './legal.types';

/** The pages other than this one, for the "see also" links. */
function getRelated(document: LegalDocument): LegalDocument[] {
  return legalDocuments.filter((item) => item !== document);
}

// One screen per route: the content is static, so each page renders on the server as is.
export function TermsPage() {
  return <LegalDocumentView document={termsDocument} related={getRelated(termsDocument)} />;
}

export function PrivacyPage() {
  return <LegalDocumentView document={privacyDocument} related={getRelated(privacyDocument)} />;
}

export function CookiesPage() {
  return <LegalDocumentView document={cookiesDocument} related={getRelated(cookiesDocument)} />;
}
