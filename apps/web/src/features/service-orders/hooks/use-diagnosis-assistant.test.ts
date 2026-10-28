// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useDiagnosisAssistant } from './use-diagnosis-assistant';

import { renderHook, inAct } from '@/test-utils/render-hook';
import type { DiagnosisSuggestion } from '@/types/entities';

const { toast, assistant } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
  assistant: { getSettings: vi.fn(), dictate: vi.fn() },
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('@/hooks/use-domain-services', () => ({ useDomainServices: () => ({ assistant }) }));

const suggestion: DiagnosisSuggestion = {
  diagnosis: 'Pastillas gastadas.',
  findings: [{ description: 'Pastillas al límite', severity: 'urgent' }],
  suggestedItems: [
    {
      kind: 'part',
      serviceTypeId: null,
      partId: 'part-1',
      description: 'Pastillas de freno',
      quantity: 1,
      unitPrice: 120000,
      reason: 'Pastillas al límite',
    },
    {
      kind: 'labor',
      serviceTypeId: 'svc-1',
      partId: null,
      description: 'Cambio de pastillas',
      quantity: 1,
      unitPrice: 50000,
      reason: 'Pastillas al límite',
    },
  ],
};

function setup(overrides: Partial<Parameters<typeof useDiagnosisAssistant>[0]> = {}) {
  const calls: string[] = [];
  const options = {
    orderId: 'order-1',
    text: 'Ruido al frenar',
    canWrite: true,
    canAddItems: true,
    saveNotes: vi.fn(() => {
      calls.push('saveNotes');
      return Promise.resolve(true);
    }),
    applyDiagnosis: vi.fn(() => Promise.resolve(true)),
    addItem: vi.fn(() => Promise.resolve(true)),
    ...overrides,
  };
  return { options, calls, render: () => renderHook(useDiagnosisAssistant, options) };
}

beforeEach(() => {
  vi.clearAllMocks();
  assistant.getSettings.mockResolvedValue({ reception: { isConfigured: true } });
  assistant.dictate.mockResolvedValue(suggestion);
});

describe('useDiagnosisAssistant', () => {
  it('is available only when the shop has the assistant and the person may write', async () => {
    expect((await setup().render()).result.isAvailable).toBe(true);

    assistant.getSettings.mockResolvedValue({ reception: { isConfigured: false } });
    expect((await setup().render()).result.isAvailable).toBe(false);

    assistant.getSettings.mockResolvedValue({ reception: { isConfigured: true } });
    expect((await setup({ canWrite: false }).render()).result.isAvailable).toBe(false);
  });

  it('is not available while the settings load or when they fail', async () => {
    assistant.getSettings.mockRejectedValue(new Error('boom'));
    expect((await setup().render()).result.isAvailable).toBe(false);
  });

  it('cannot run on an empty diagnosis', async () => {
    expect((await setup({ text: '   ' }).render()).result.canRun).toBe(false);
    expect((await setup({ text: 'x'.repeat(4001) }).render()).result.canRun).toBe(false);
    expect((await setup().render()).result.canRun).toBe(true);
  });

  it('saves what is typed, then sends it with the order id', async () => {
    const { render, calls, options } = setup();
    assistant.dictate.mockImplementation(() => {
      calls.push('dictate');
      return Promise.resolve(suggestion);
    });
    const hook = await render();

    await inAct(() => hook.result.run());

    expect(calls).toEqual(['saveNotes', 'dictate']);
    expect(assistant.dictate).toHaveBeenCalledWith('diagnosis', {
      text: 'Ruido al frenar',
      orderId: 'order-1',
    });
    expect(options.applyDiagnosis).not.toHaveBeenCalled();
    expect(options.addItem).not.toHaveBeenCalled();
  });

  it('opens a preview with everything checked and nothing applied', async () => {
    const hook = await setup().render();

    await inAct(() => hook.result.run());

    expect(hook.result.isRunning).toBe(false);
    expect(hook.result.proposal).toMatchObject({
      diagnosis: 'Pastillas gastadas.',
      includeFindings: true,
      selected: [0, 1],
      suggestion,
    });
  });

  it('shows no items when the order no longer takes them', async () => {
    const hook = await setup({ canAddItems: false }).render();

    await inAct(() => hook.result.run());

    expect(hook.result.proposal?.items).toEqual([]);
  });

  it('says it is running and does not run twice', async () => {
    let finish: (value: DiagnosisSuggestion) => void = () => undefined;
    assistant.dictate.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const hook = await setup().render();

    let first: Promise<void> = Promise.resolve();
    await inAct(() => {
      first = hook.result.run();
    });
    expect(hook.result.isRunning).toBe(true);
    expect(hook.result.canRun).toBe(false);

    await inAct(async () => {
      finish(suggestion);
      await first;
    });
    expect(hook.result.isRunning).toBe(false);
    expect(assistant.dictate).toHaveBeenCalledTimes(1);
  });

  it('tells why it failed and opens nothing', async () => {
    assistant.dictate.mockRejectedValue({ code: 'AI_DICTATION_FAILED' });
    const hook = await setup().render();

    await inAct(() => hook.result.run());

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(hook.result.proposal).toBeNull();
    expect(hook.result.isRunning).toBe(false);
  });

  it('goes on to ask even if the diagnosis could not be saved first', async () => {
    const hook = await setup({ saveNotes: vi.fn(() => Promise.resolve(false)) }).render();

    await inAct(() => hook.result.run());

    expect(assistant.dictate).toHaveBeenCalledTimes(1);
    expect(hook.result.proposal).not.toBeNull();
  });

  it('lets the person edit the text, drop the findings and uncheck an item', async () => {
    const hook = await setup().render();
    await inAct(() => hook.result.run());

    await inAct(() => {
      hook.result.setDiagnosis('Frenos al límite.');
    });
    await inAct(() => {
      hook.result.setIncludeFindings(false);
    });
    await inAct(() => {
      hook.result.toggleItem(0, false);
    });

    expect(hook.result.proposal).toMatchObject({
      diagnosis: 'Frenos al límite.',
      includeFindings: false,
      selected: [1],
    });
    await inAct(() => {
      hook.result.toggleItem(0, true);
    });
    expect(hook.result.proposal?.selected).toEqual([0, 1]);
  });

  it('changes nothing when the person cancels', async () => {
    const { render, options } = setup();
    const hook = await render();
    await inAct(() => hook.result.run());

    await inAct(() => {
      hook.result.dismiss();
    });

    expect(hook.result.proposal).toBeNull();
    expect(options.applyDiagnosis).not.toHaveBeenCalled();
    expect(options.addItem).not.toHaveBeenCalled();
  });

  it('saves the diagnosis and adds only the checked items', async () => {
    const { render, options } = setup();
    const hook = await render();
    await inAct(() => hook.result.run());
    await inAct(() => {
      hook.result.toggleItem(0, false);
    });

    await inAct(() => hook.result.apply());

    expect(options.applyDiagnosis).toHaveBeenCalledWith(
      'Pastillas gastadas.\n\nHallazgos:\n- Urgente: Pastillas al límite'
    );
    expect(options.addItem).toHaveBeenCalledTimes(1);
    expect(options.addItem).toHaveBeenCalledWith({
      kind: 'labor',
      serviceTypeId: 'svc-1',
      partId: null,
      description: 'Cambio de pastillas',
      quantity: 1,
      unitPrice: 50000,
    });
    expect(toast.success).toHaveBeenCalledWith('Diagnóstico actualizado y 1 ítem agregado.');
    expect(hook.result.proposal).toBeNull();
  });

  it('counts several items and says so when there are none', async () => {
    const { render } = setup();
    const hook = await render();
    await inAct(() => hook.result.run());
    await inAct(() => hook.result.apply());
    expect(toast.success).toHaveBeenLastCalledWith('Diagnóstico actualizado y 2 ítems agregados.');

    await inAct(() => hook.result.run());
    await inAct(() => {
      hook.result.toggleItem(0, false);
    });
    await inAct(() => {
      hook.result.toggleItem(1, false);
    });
    await inAct(() => hook.result.apply());
    expect(toast.success).toHaveBeenLastCalledWith('Diagnóstico actualizado.');
  });

  it('keeps going when an item fails and says which', async () => {
    const addItem = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(true);
    const { render, options } = setup({ addItem });
    const hook = await render();
    await inAct(() => hook.result.run());

    await inAct(() => hook.result.apply());

    expect(options.applyDiagnosis).toHaveBeenCalledTimes(1);
    expect(addItem).toHaveBeenCalledTimes(2);
    expect(toast.warning).toHaveBeenCalledWith('No se pudo agregar: Pastillas de freno.');
    expect(toast.success).toHaveBeenCalledWith('Diagnóstico actualizado y 1 ítem agregado.');
    expect(hook.result.proposal).toBeNull();
  });

  it('treats an item that answers false as failed', async () => {
    const addItem = vi.fn().mockResolvedValue(false);
    const hook = await setup({ addItem }).render();
    await inAct(() => hook.result.run());

    await inAct(() => hook.result.apply());

    expect(toast.warning).toHaveBeenCalledWith(
      'No se pudieron agregar: Pastillas de freno, Cambio de pastillas.'
    );
    expect(toast.success).toHaveBeenCalledWith('Diagnóstico actualizado.');
  });

  it('does not lose the items when the diagnosis could not be saved, and says so', async () => {
    const applyDiagnosis = vi.fn(() => Promise.resolve(false));
    const { render, options } = setup({ applyDiagnosis });
    const hook = await render();
    await inAct(() => hook.result.run());

    await inAct(() => hook.result.apply());

    expect(options.addItem).toHaveBeenCalledTimes(2);
    expect(toast.error).toHaveBeenCalledWith(
      'No se pudo guardar el diagnóstico. Quedó en la caja: reintentá desde ahí.'
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('refuses to apply a text the order would not take', async () => {
    const { render, options } = setup();
    const hook = await render();
    await inAct(() => hook.result.run());
    await inAct(() => {
      hook.result.setDiagnosis('a'.repeat(4001));
    });

    expect(hook.result.application?.isTooLong).toBe(true);
    await inAct(() => hook.result.apply());

    expect(options.applyDiagnosis).not.toHaveBeenCalled();
    expect(hook.result.proposal).not.toBeNull();
  });
});
