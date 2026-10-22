import { describe, expect, it } from 'vitest';

import { createSecretBox } from './secret-box.js';

describe('createSecretBox', () => {
  const box = createSecretBox('a server secret long enough to matter');

  it('opens what it sealed, without keeping it in clear', () => {
    const sealed = box.seal('sk-ant-api03-secret');
    expect(sealed).not.toContain('sk-ant');
    expect(box.open(sealed)).toBe('sk-ant-api03-secret');
  });

  it('seals the same text differently each time', () => {
    expect(box.seal('same')).not.toBe(box.seal('same'));
  });

  it('refuses text sealed with another secret or changed', () => {
    const sealed = box.seal('sk-ant-api03-secret');
    expect(() => createSecretBox('another secret entirely').open(sealed)).toThrow();
    expect(() => box.open(`${sealed.slice(0, -2)}xx`)).toThrow();
    expect(() => box.open('plain text')).toThrow();
  });
});
