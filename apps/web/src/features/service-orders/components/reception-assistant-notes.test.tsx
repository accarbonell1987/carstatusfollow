// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ReceptionAssistantNotes } from './reception-assistant-notes';

import { button, click, field, renderComponent, typeInto } from '@/test-utils/render-component';
import type { IntakeProposal } from '@/types/entities';

const { useDictation } = vi.hoisted(() => ({ useDictation: vi.fn() }));
vi.mock('@/hooks/use-dictation', () => ({ useDictation }));

const proposal = {
  vehicle: null,
  vehicleHint: null,
  questions: ['¿Desde cuándo suena?', '¿Cuántos km tiene?'],
  inferredFields: [],
} as unknown as IntakeProposal;

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;

function render(props: Partial<Parameters<typeof ReceptionAssistantNotes>[0]> = {}) {
  const onAnswerChange = vi.fn();
  const onComplete = vi.fn();
  return renderComponent(
    <ReceptionAssistantNotes
      proposal={proposal}
      hasVehicle
      answers={{}}
      isDrafting={false}
      onAnswerChange={onAnswerChange}
      onComplete={onComplete}
      {...props}
    />
  ).then((result) => {
    mounted = result;
    return { onAnswerChange, onComplete };
  });
}

afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});
beforeEach(() => {
  useDictation.mockReturnValue({
    isSupported: false,
    isListening: false,
    isTranscribing: false,
    interim: '',
    start: vi.fn(),
    stop: vi.fn(),
  });
});

describe('ReceptionAssistantNotes: answering the questions', () => {
  it('reports what the person types under a question, keyed by that question', async () => {
    const { onAnswerChange } = await render();

    await typeInto(field('Tu respuesta a: ¿Desde cuándo suena?'), 'Hace una semana');

    expect(onAnswerChange).toHaveBeenCalledWith('¿Desde cuándo suena?', 'Hace una semana');
  });

  it('keeps the button off until an answer is filled, then completes with the answers', async () => {
    const empty = await render({ answers: { '¿Desde cuándo suena?': '  ' } });
    expect(button('Completar con las respuestas')?.hasAttribute('disabled')).toBe(true);
    await mounted?.unmount();

    const { onComplete } = await render({ answers: { '¿Desde cuándo suena?': 'Una semana' } });
    await click(button('Completar con las respuestas'));
    expect(onComplete).toHaveBeenCalledOnce();
    expect(empty.onComplete).not.toHaveBeenCalled();
  });

  it('keeps the button off while the assistant is drafting', async () => {
    await render({ answers: { '¿Desde cuándo suena?': 'Una semana' }, isDrafting: true });

    expect(button(/Completando/)?.hasAttribute('disabled')).toBe(true);
  });
});
