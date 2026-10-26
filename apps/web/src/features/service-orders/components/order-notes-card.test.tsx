// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OrderNotesCard } from './order-notes-card';

import { button, click, renderComponent } from '@/test-utils/render-component';
import { inAct } from '@/test-utils/render-hook';

const { useDictation } = vi.hoisted(() => ({ useDictation: vi.fn() }));
vi.mock('@/hooks/use-dictation', () => ({ useDictation }));

const form = { odometerIn: '', complaint: 'Ruido', diagnosis: 'Frenos', notes: '', tax: '' };
const assistant = { canRun: true, isRunning: false, isTooLong: false, onComplete: vi.fn() };

function render(props: Partial<Parameters<typeof OrderNotesCard>[0]> = {}) {
  return renderComponent(
    <OrderNotesCard
      form={form}
      status="idle"
      isOdometerValid
      onChange={vi.fn()}
      onFlush={vi.fn()}
      onRetry={vi.fn()}
      {...props}
    />
  );
}

/** Radix tabs open on mouse down, not on click. */
const openTab = (name: string) =>
  inAct(() => {
    button(name)?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
  });

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});
beforeEach(() => {
  vi.clearAllMocks();
  useDictation.mockReturnValue({
    isSupported: false,
    isListening: false,
    isTranscribing: false,
    interim: '',
    start: vi.fn(),
    stop: vi.fn(),
  });
});

describe('OrderNotesCard diagnosis assistant', () => {
  it('has no "Completar con IA" without the assistant', async () => {
    mounted = await render();
    await openTab('Diagnóstico');

    expect(button('Completar con IA')).toBeNull();
  });

  it('has the button only in the Diagnóstico tab', async () => {
    mounted = await render({ diagnosisAssistant: assistant });
    expect(button('Completar con IA')).toBeNull();

    await openTab('Diagnóstico');
    expect(button('Completar con IA')).not.toBeNull();

    await openTab('Notas internas');
    expect(button('Completar con IA')).toBeNull();
  });

  it('asks the assistant when pressed', async () => {
    mounted = await render({ diagnosisAssistant: assistant });
    await openTab('Diagnóstico');

    await click(button('Completar con IA'));

    expect(assistant.onComplete).toHaveBeenCalledTimes(1);
  });

  it('is disabled when there is nothing to complete', async () => {
    mounted = await render({ diagnosisAssistant: { ...assistant, canRun: false } });
    await openTab('Diagnóstico');

    expect((button('Completar con IA') as HTMLButtonElement).disabled).toBe(true);
  });

  it('says it is thinking and cannot be pressed twice', async () => {
    mounted = await render({
      diagnosisAssistant: { ...assistant, canRun: false, isRunning: true },
    });
    await openTab('Diagnóstico');

    expect((button('Pensando…') as HTMLButtonElement).disabled).toBe(true);
    expect(button('Completar con IA')).toBeNull();
  });

  it('explains why a diagnosis that long cannot be completed', async () => {
    mounted = await render({
      diagnosisAssistant: { ...assistant, canRun: false, isTooLong: true },
    });
    await openTab('Diagnóstico');

    expect(document.body.textContent).toContain('4000');
  });

  it('dictates the diagnosis with its own profile and the other boxes with none', async () => {
    mounted = await render();
    expect(useDictation).toHaveBeenLastCalledWith(expect.any(Function), undefined);

    await openTab('Diagnóstico');
    expect(useDictation).toHaveBeenLastCalledWith(expect.any(Function), 'diagnosis');

    await openTab('Notas internas');
    expect(useDictation).toHaveBeenLastCalledWith(expect.any(Function), undefined);
  });
});
