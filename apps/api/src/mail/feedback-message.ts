import type { Feedback, FeedbackKind } from '../domain/feedback.js';

import type { MailMessage } from './mailer.js';
import { escapeHtml } from './messages.js';

// Read by whoever builds CarStatus, in Spanish like the rest of the copy.

const kindCopy: Record<FeedbackKind, string> = {
  problem: 'Problema',
  idea: 'Idea',
  praise: 'Me gusta',
};

const roleCopy: Record<string, string> = {
  owner: 'dueño',
  front_desk: 'asesor',
  // Feedback copies its author's role, so rows from before the role was dropped keep it.
  mechanic: 'mecánico',
};

function describeAuthor({ author }: Feedback): string {
  const who = author.kind === 'customer' ? 'cliente' : (roleCopy[author.role ?? ''] ?? 'personal');
  return `${author.name} (${who})`;
}

/** One comment, with everything needed to answer it from the inbox: replying reaches the author. */
export function feedbackMessage(to: string, feedback: Feedback): MailMessage {
  const subject = `[CarStatus] ${kindCopy[feedback.kind]} de ${feedback.shopName}`;
  const details: [string, string | null][] = [
    ['Taller', feedback.shopName],
    ['De', describeAuthor(feedback)],
    ['Email', feedback.author.email],
    ['Pantalla', feedback.page],
    ['Navegador', feedback.userAgent],
    ['Versión', feedback.appVersion],
    ['Captura', feedback.photoKey ? 'Adjuntó una; está en el backoffice de Corehub.' : null],
  ];
  const shown = details.filter((detail): detail is [string, string] => detail[1] !== null);

  const text = [feedback.message, '', ...shown.map(([label, value]) => `${label}: ${value}`)].join(
    '\n'
  );
  const html = [
    `<p style="white-space:pre-wrap">${escapeHtml(feedback.message)}</p>`,
    '<table style="font-size:13px;color:#555">',
    ...shown.map(
      ([label, value]) =>
        `<tr><td style="padding-right:12px"><strong>${label}</strong></td><td>${escapeHtml(value)}</td></tr>`
    ),
    '</table>',
  ].join('\n');

  return { to, subject, text, html, replyTo: feedback.author.email ?? undefined };
}
