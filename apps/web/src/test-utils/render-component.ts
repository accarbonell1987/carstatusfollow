import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';

import { inAct } from './render-hook';

/** Radix measures some controls with it; jsdom has none. */
class ResizeObserverStub {
  observe() {
    /* nothing to measure */
  }
  unobserve() {
    /* nothing to measure */
  }
  disconnect() {
    /* nothing to measure */
  }
}
if (!('ResizeObserver' in globalThis)) {
  globalThis.ResizeObserver = ResizeObserverStub;
}

/**
 * Mounts a component in jsdom (`// @vitest-environment jsdom`) and gives back helpers that act
 * like a person: dialogs render in a portal, so queries go to the whole document.
 */
export async function renderComponent(element: ReactElement) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await inAct(() => {
    root.render(element);
  });
  return {
    rerender: (next: ReactElement) =>
      inAct(() => {
        root.render(next);
      }),
    unmount: async () => {
      await inAct(() => {
        root.unmount();
      });
      container.remove();
    },
  };
}

/** The first element of a kind whose accessible name is (or matches) `name`. */
export function find(selector: string, name: string | RegExp): HTMLElement | null {
  return (
    [...document.querySelectorAll<HTMLElement>(selector)].find((element) => {
      const text = accessibleName(element);
      return typeof name === 'string' ? text === name : name.test(text);
    }) ?? null
  );
}

export const button = (name: string | RegExp) => find('button', name);
export const checkbox = (name: string | RegExp) => find('[role="checkbox"]', name);
export const field = (name: string | RegExp) =>
  find('textarea, input', name) as HTMLTextAreaElement | HTMLInputElement | null;

/** The label a screen reader would read: aria-label, a linked <label>, or the content. */
export function accessibleName(element: HTMLElement): string {
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel) {
    return ariaLabel;
  }
  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy) {
    return labelledBy
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ')
      .trim();
  }
  if (element.id) {
    const label = document.querySelector(`label[for="${element.id}"]`);
    if (label) {
      return label.textContent.trim();
    }
  }
  return element.textContent.trim();
}

export const click = (element: HTMLElement | null) =>
  inAct(() => {
    if (!element) {
      throw new Error('Nothing to click');
    }
    element.click();
  });

/** Types into a controlled field the way the browser tells React about it. */
export const typeInto = (field: HTMLTextAreaElement | HTMLInputElement | null, value: string) =>
  inAct(() => {
    if (!field) {
      throw new Error('Nothing to type into');
    }
    const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, 'value')?.set?.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
