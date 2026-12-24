// @vitest-environment jsdom
import { ServiceError } from '@core/core/errors';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePriceChange } from './use-price-change';

import { inAct, renderHook } from '@/test-utils/render-hook';

const { toast, parts } = vi.hoisted(() => ({
  toast: { success: vi.fn() },
  parts: {
    listBrands: vi.fn(),
    previewPriceChange: vi.fn(),
    applyPriceChange: vi.fn(),
    findPriceChange: vi.fn(),
  },
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('@/hooks/use-domain-services', () => ({ useDomainServices: () => ({ parts }) }));

const connectionLost = new ServiceError('Network Error', null, 'ERR_NETWORK', '/parts');
const onSettled = vi.fn();
const mount = () => renderHook(usePriceChange, { shopId: 'shop-1', onSettled });
type Hook = Awaited<ReturnType<typeof mount>>;

const previewTenPercent = async (hook: Hook) => {
  await inAct(() => {
    hook.result.onOpen();
  });
  await inAct(() => {
    hook.result.onFormChange({ ...hook.result.form, percent: '10' });
  });
  await inAct(() => {
    hook.result.onPreview();
  });
};
const apply = (hook: Hook) =>
  inAct(() => {
    hook.result.onApply();
  });
const check = (hook: Hook) =>
  inAct(() => {
    hook.result.onCheck();
  });

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.clear();
  parts.listBrands.mockResolvedValue([]);
  let previews = 0;
  parts.previewPriceChange.mockImplementation(() => {
    previews += 1;
    return Promise.resolve({
      total: 1,
      changed: 1,
      unpriced: 0,
      examples: [],
      previewToken: `token-${String(previews)}`,
    });
  });
});

describe('usePriceChange when the connection drops while applying', () => {
  it('asks whether it was saved instead of letting it be applied again', async () => {
    parts.applyPriceChange.mockRejectedValueOnce(connectionLost);
    parts.findPriceChange.mockResolvedValueOnce({ changed: 1 });
    const hook = await mount();
    await previewTenPercent(hook);
    await apply(hook);

    expect(hook.result.outcome).toBe('unknown');
    expect(hook.result.isOpen).toBe(true);

    // Neither path to a second raise works until the first one is settled.
    await apply(hook);
    await inAct(() => {
      hook.result.onPreview();
    });
    expect(parts.applyPriceChange).toHaveBeenCalledTimes(1);
    expect(parts.previewPriceChange).toHaveBeenCalledTimes(1);

    await check(hook);
    expect(parts.findPriceChange).toHaveBeenCalledWith('token-1');
    expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('ya se había guardado'));
    expect(hook.result.isOpen).toBe(false);
  });

  it('still asks after closing the dialog or reloading the page', async () => {
    parts.applyPriceChange.mockRejectedValueOnce(connectionLost);
    const hook = await mount();
    await previewTenPercent(hook);
    await apply(hook);
    await inAct(() => {
      hook.result.onClose();
    });
    await inAct(() => {
      hook.result.onOpen();
    });
    expect(hook.result.outcome).toBe('unknown');
    await hook.unmount();

    const reloaded = await mount();
    await inAct(() => {
      reloaded.result.onOpen();
    });
    expect(reloaded.result.outcome).toBe('unknown');
    expect(reloaded.result.form.percent).toBe('10');
  });

  it('keeps asking while the check fails too', async () => {
    parts.applyPriceChange.mockRejectedValueOnce(connectionLost);
    parts.findPriceChange.mockRejectedValueOnce(connectionLost);
    const hook = await mount();
    await previewTenPercent(hook);
    await apply(hook);
    await check(hook);

    expect(hook.result.outcome).toBe('unknown');
    expect(hook.result.errorMessage).toContain('No pudimos conectar');
  });

  it('lets the same change be applied when it had not been saved', async () => {
    parts.applyPriceChange
      .mockRejectedValueOnce(connectionLost)
      .mockResolvedValueOnce({ changed: 1, isRepeat: false });
    parts.findPriceChange.mockResolvedValueOnce({ changed: null });
    const hook = await mount();
    await previewTenPercent(hook);
    await apply(hook);
    await check(hook);
    expect(hook.result.outcome).toBe('notSaved');

    await apply(hook);
    expect(parts.applyPriceChange).toHaveBeenLastCalledWith({
      percent: 10,
      brand: null,
      previewToken: 'token-1',
    });
    expect(toast.success).toHaveBeenCalledWith('Cambió el precio de 1 repuesto.');
  });
});

it('starts clean after a change that was saved or refused', async () => {
  parts.applyPriceChange
    .mockResolvedValueOnce({ changed: 1, isRepeat: false })
    .mockRejectedValueOnce(new ServiceError('Conflict', 409, 'ERR_BAD_REQUEST', '/parts'));
  const hook = await mount();
  await previewTenPercent(hook);
  await apply(hook);
  expect(hook.result.isOpen).toBe(false);

  await previewTenPercent(hook);
  await apply(hook);
  expect(hook.result.outcome).toBeNull();
  expect(hook.result.preview).toBeNull();
  expect(hook.result.errorMessage).not.toBeNull();
  expect(window.localStorage).toHaveLength(0);
});
