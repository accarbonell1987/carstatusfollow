/**
 * Copies text, also where the Clipboard API does not exist: browsers only offer it on HTTPS
 * and localhost, so a phone opening the local Docker by its LAN address (plain HTTP) needs the
 * old selection-based copy. Throws when neither works.
 */
export async function copyText(text: string): Promise<void> {
  if (window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  // Off screen but still selectable; iOS ignores selections of hidden elements.
  field.style.position = 'fixed';
  field.style.top = '-1000px';
  document.body.append(field);
  field.select();
  field.setSelectionRange(0, text.length);
  try {
    // The only copy that works outside a secure context; deprecated but still supported.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    if (!document.execCommand('copy')) {
      throw new Error('Copy command was refused');
    }
  } finally {
    field.remove();
  }
}
