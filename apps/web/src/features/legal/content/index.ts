import type { LegalDocument } from '../legal.types';

import { cookiesDocument } from './cookies';
import { privacyDocument } from './privacy';
import { termsDocument } from './terms';

export { cookiesDocument, privacyDocument, termsDocument };

/** Every legal page, in the order the footer lists them. */
export const legalDocuments: LegalDocument[] = [termsDocument, privacyDocument, cookiesDocument];
