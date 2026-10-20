import { afterEach, describe, expect, it, vi } from 'vitest';

import { copyText } from './clipboard';

/** A stand-in for the document's selection copy, recording what it was asked to copy. */
function stubSelectionCopy(isAccepted: boolean) {
  const copied: string[] = [];
  const field = {
    value: '',
    style: {},
    setAttribute: vi.fn(),
    select: vi.fn(),
    setSelectionRange: vi.fn(),
    remove: vi.fn(),
  };
  vi.stubGlobal('document', {
    createElement: () => field,
    body: { append: vi.fn() },
    execCommand: () => {
      copied.push(field.value);
      return isAccepted;
    },
  });
  return { copied, field };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('copyText', () => {
  it('uses the Clipboard API when it works', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('window', { isSecureContext: true });
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const { copied } = stubSelectionCopy(true);

    await copyText('https://link');

    expect(writeText).toHaveBeenCalledWith('https://link');
    expect(copied).toEqual([]);
  });

  it('falls back to the selection copy when the Clipboard API is refused', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('NotAllowedError'));
    vi.stubGlobal('window', { isSecureContext: true });
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const { copied, field } = stubSelectionCopy(true);

    await copyText('https://link');

    expect(copied).toEqual(['https://link']);
    expect(field.remove).toHaveBeenCalled();
  });

  it('uses the selection copy outside a secure context', async () => {
    vi.stubGlobal('window', { isSecureContext: false });
    vi.stubGlobal('navigator', {});
    const { copied } = stubSelectionCopy(true);

    await copyText('https://link');

    expect(copied).toEqual(['https://link']);
  });

  it('throws when no way of copying works', async () => {
    vi.stubGlobal('window', { isSecureContext: false });
    vi.stubGlobal('navigator', {});
    stubSelectionCopy(false);

    await expect(copyText('https://link')).rejects.toThrow();
  });
});
