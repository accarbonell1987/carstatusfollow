// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { DiagnosisProposal } from '../diagnosis-suggestion';

import { DiagnosisSuggestionDialog } from './diagnosis-suggestion-dialog';

import { formatMoney } from '@/shared';
import {
  button,
  checkbox,
  field,
  renderComponent,
  typeInto,
  click,
} from '@/test-utils/render-component';
import { inAct } from '@/test-utils/render-hook';

// The box has a microphone; these tests are about the proposal, so it stays off.
vi.mock('@/hooks/use-dictation', () => ({
  useDictation: () => ({
    isSupported: false,
    isListening: false,
    isTranscribing: false,
    interim: '',
  }),
}));

const proposal: DiagnosisProposal = {
  suggestion: {
    diagnosis: 'Pastillas gastadas.',
    findings: [
      { description: 'Pastillas al límite', severity: 'urgent' },
      { description: 'Aceite sucio', severity: 'monitor' },
      { description: 'Correa con grietas', severity: 'soon' },
    ],
    suggestedItems: [],
  },
  diagnosis: 'Pastillas gastadas.',
  includeFindings: true,
  items: [
    {
      kind: 'part',
      serviceTypeId: null,
      partId: 'part-1',
      description: 'Pastillas de freno',
      quantity: 2,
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
      reason: 'Mano de obra del cambio',
    },
  ],
  selected: [0, 1],
};

function setup(props: Partial<Parameters<typeof DiagnosisSuggestionDialog>[0]> = {}) {
  const handlers = {
    onDiagnosisChange: vi.fn(),
    onIncludeFindingsChange: vi.fn(),
    onToggleItem: vi.fn(),
    onApply: vi.fn(),
    onCancel: vi.fn(),
  };
  const render = () =>
    renderComponent(
      <DiagnosisSuggestionDialog
        proposal={proposal}
        currentText="Ruido al frenar"
        currency="PYG"
        canAddItems
        isTooLong={false}
        isApplying={false}
        {...handlers}
        {...props}
      />
    );
  return { handlers, render };
}

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});

describe('DiagnosisSuggestionDialog', () => {
  it('renders nothing without a proposal', async () => {
    mounted = await setup({ proposal: null }).render();

    expect(document.body.textContent).not.toContain('Diagnóstico sugerido');
  });

  it('is a dialog with a title and a description', async () => {
    mounted = await setup().render();

    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog?.getAttribute('aria-describedby')).toBeTruthy();
    expect(document.body.textContent).toContain('Diagnóstico sugerido');
    expect(document.body.textContent).toContain('no se guarda nada hasta que apliques');
  });

  it('shows the proposed text in a box the person can edit', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    const box = field('Diagnóstico propuesto') as HTMLTextAreaElement;
    expect(box.value).toBe('Pastillas gastadas.');
    await typeInto(box, 'Pastillas y discos gastados.');

    expect(handlers.onDiagnosisChange).toHaveBeenCalledWith('Pastillas y discos gastados.');
  });

  it('shows what the order says now, to compare, only when it says something', async () => {
    mounted = await setup().render();
    expect(document.body.textContent).toContain('Lo que dice ahora');
    expect(document.body.textContent).toContain('Ruido al frenar');
    await mounted.unmount();

    mounted = await setup({ currentText: '   ' }).render();
    expect(document.body.textContent).not.toContain('Lo que dice ahora');
  });

  it('lists the findings with their severity', async () => {
    mounted = await setup().render();

    const items = [...document.querySelectorAll('[data-slot="finding"]')].map(
      (item) => item.textContent
    );
    expect(items).toEqual([
      'UrgentePastillas al límite',
      'VigilarAceite sucio',
      'ProntoCorrea con grietas',
    ]);
  });

  it('lets the person choose whether the findings go into the text', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    const toggle = checkbox('Agregar hallazgos al diagnóstico');
    expect(toggle?.getAttribute('aria-checked')).toBe('true');
    await click(toggle);

    expect(handlers.onIncludeFindingsChange).toHaveBeenCalledWith(false);
  });

  it('lists the suggested items checked, with quantity, price and reason', async () => {
    mounted = await setup().render();

    const parts = checkbox(/Pastillas de freno/);
    expect(parts?.getAttribute('aria-checked')).toBe('true');
    expect(checkbox(/Cambio de pastillas/)?.getAttribute('aria-checked')).toBe('true');
    expect(document.body.textContent).toContain(`2 × Pastillas de freno`);
    expect(document.body.textContent).toContain(formatMoney(120000, 'PYG'));
    expect(document.body.textContent).toContain('Mano de obra del cambio');
  });

  it('leaves an unchecked item unchecked and reports the toggles by position', async () => {
    const { handlers, render } = setup({ proposal: { ...proposal, selected: [1] } });
    mounted = await render();

    expect(checkbox(/Pastillas de freno/)?.getAttribute('aria-checked')).toBe('false');
    await click(checkbox(/Cambio de pastillas/));
    await click(checkbox(/Pastillas de freno/));

    expect(handlers.onToggleItem).toHaveBeenNthCalledWith(1, 1, false);
    expect(handlers.onToggleItem).toHaveBeenNthCalledWith(2, 0, true);
  });

  it('says when there are no suggested items', async () => {
    mounted = await setup({ proposal: { ...proposal, items: [], selected: [] } }).render();

    expect(document.body.textContent).toContain('Sin ítems sugeridos.');
  });

  it('shows no items at all when the order no longer takes them', async () => {
    mounted = await setup({ canAddItems: false }).render();

    expect(document.body.textContent).not.toContain('Pastillas de freno');
    expect(document.body.textContent).not.toContain('Sin ítems sugeridos.');
  });

  it('applies with Aplicar and does nothing else', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await click(button('Aplicar'));

    expect(handlers.onApply).toHaveBeenCalledTimes(1);
    expect(handlers.onCancel).not.toHaveBeenCalled();
  });

  it('cancels with Cancelar without applying', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await click(button('Cancelar'));

    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
    expect(handlers.onApply).not.toHaveBeenCalled();
  });

  it('cancels with Escape', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await inAct(() => {
      document
        .querySelector('[role="dialog"]')
        ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
    expect(handlers.onApply).not.toHaveBeenCalled();
  });

  it('cannot apply while it applies or when the text would not fit', async () => {
    mounted = await setup({ isApplying: true }).render();
    expect((button(/Aplicando/) as HTMLButtonElement).disabled).toBe(true);
    expect((button('Cancelar') as HTMLButtonElement).disabled).toBe(true);
    await mounted.unmount();

    mounted = await setup({ isTooLong: true }).render();
    expect((button('Aplicar') as HTMLButtonElement).disabled).toBe(true);
    expect(document.body.textContent).toContain('4000');
  });
});
