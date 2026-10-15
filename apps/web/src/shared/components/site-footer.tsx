import Link from 'next/link';

import { appVersion } from '@/shared/app-version';
import { routes } from '@/shared/routes';

interface SiteFooterProps {
  /** Links of the screen it closes, shown before the legal ones (the portal's help). */
  children?: React.ReactNode | undefined;
}

const legalLinks = [
  { href: routes.legalTerms, label: 'Términos' },
  { href: routes.legalPrivacy, label: 'Privacidad' },
  { href: routes.legalCookies, label: 'Cookies' },
];

/**
 * The end of every screen, signed in or not: the legal pages are always one tap away, and the
 * version says which deploy someone is looking at when they report a problem. Not sticky, so
 * it takes no room on a phone.
 */
export function SiteFooter({ children }: SiteFooterProps) {
  return (
    <footer className="text-muted-foreground border-t text-xs">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-3 px-4 py-6 text-center">
        {children}
        <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-2">
          {legalLinks.map((link, index) => (
            <span key={link.href} className="flex items-center gap-x-2">
              {index > 0 ? <span aria-hidden="true">·</span> : null}
              <Link
                href={link.href}
                className="hover:text-foreground underline-offset-4 hover:underline"
              >
                {link.label}
              </Link>
            </span>
          ))}
        </nav>
        <p>
          © 2026 CarStatus · Versión <span className="font-mono">{appVersion}</span>
        </p>
      </div>
    </footer>
  );
}
