'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';

import {
  describePriceChangeResult,
  describeRepeatedPriceChange,
  EMPTY_PRICE_CHANGE_FORM,
  isOutcomeUnknown,
  readPriceChange,
  type PreviewedPriceChange,
  type PriceChangeForm,
  type PriceChangeOutcome,
} from '../price-change';
import { createUnsettledPriceChangeStorage } from '../unsettled-price-change-storage';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

interface UsePriceChangeOptions {
  shopId: string;
  /** Refreshes the list after trying to apply, whether or not it worked. */
  onSettled: () => Promise<void> | void;
}

/**
 * Raising or lowering the reference prices by a percentage: preview first, then apply. When the
 * answer to applying is lost, nothing else can be done until asking whether it was saved.
 */
export function usePriceChange({ shopId, onSettled }: UsePriceChangeOptions) {
  const { parts } = useDomainServices();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState<PriceChangeForm>(EMPTY_PRICE_CHANGE_FORM);
  const [brands, setBrands] = useState<string[]>([]);
  // Kept with the request it answers, so what is applied is what was shown.
  const [previewed, setPreviewed] = useState<PreviewedPriceChange | null>(null);
  const [outcome, setOutcome] = useState<PriceChangeOutcome | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  // A second click can land before React disables the button.
  const isBusy = useRef(false);
  const unsettled = createUnsettledPriceChangeStorage(shopId);

  const open = async () => {
    const pending = outcome === 'unknown' ? previewed : unsettled.get();
    setForm(pending?.form ?? EMPTY_PRICE_CHANGE_FORM);
    setPreviewed(pending);
    setOutcome(pending ? 'unknown' : null);
    setErrorMessage(null);
    setIsOpen(true);
    try {
      setBrands(await parts.listBrands());
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  const changeForm = (next: PriceChangeForm) => {
    setForm(next);
    setPreviewed(null);
    setOutcome(null);
    setErrorMessage(null);
  };

  const run = async (setIsRunning: (isRunning: boolean) => void, task: () => Promise<void>) => {
    if (isBusy.current) {
      return;
    }
    isBusy.current = true;
    setIsRunning(true);
    setErrorMessage(null);
    try {
      await task();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      isBusy.current = false;
      setIsRunning(false);
    }
  };

  const preview = () => {
    if (outcome === 'unknown') {
      return;
    }
    const result = readPriceChange(form);
    if ('error' in result) {
      setErrorMessage(result.error);
      return;
    }
    const { request } = result;
    void run(setIsPreviewing, async () => {
      setPreviewed(null);
      setOutcome(null);
      setPreviewed({ form, request, preview: await parts.previewPriceChange(request) });
    });
  };

  const apply = () => {
    if (!previewed || outcome === 'unknown') {
      return;
    }
    void run(setIsApplying, async () => {
      // Before sending: the page can be closed while the request is on its way.
      unsettled.set(previewed);
      try {
        const { changed, isRepeat } = await parts.applyPriceChange({
          ...previewed.request,
          previewToken: previewed.preview.previewToken,
        });
        unsettled.clear();
        toast.success(
          isRepeat ? describeRepeatedPriceChange(changed) : describePriceChangeResult(changed)
        );
        setIsOpen(false);
      } catch (error) {
        if (isOutcomeUnknown(error)) {
          setOutcome('unknown');
          return;
        }
        unsettled.clear();
        setPreviewed(null);
        setOutcome(null);
        throw error;
      } finally {
        // Also after a refusal: it usually means the list on screen is out of date.
        await onSettled();
      }
    });
  };

  const check = () => {
    if (!previewed) {
      return;
    }
    void run(setIsChecking, async () => {
      const { changed } = await parts.findPriceChange(previewed.preview.previewToken);
      unsettled.clear();
      if (changed === null) {
        setOutcome('notSaved');
        return;
      }
      setOutcome(null);
      toast.success(describeRepeatedPriceChange(changed));
      setIsOpen(false);
      await onSettled();
    });
  };

  // Shaped like PriceChangeDialog's props, so the page spreads it as is.
  return {
    isOpen,
    form,
    brands,
    request: previewed?.request ?? null,
    preview: previewed?.preview ?? null,
    outcome,
    errorMessage,
    isPreviewing,
    isApplying,
    isChecking,
    onOpen: () => {
      void open();
    },
    onClose: () => {
      if (!isBusy.current) {
        setIsOpen(false);
      }
    },
    onFormChange: changeForm,
    onPreview: preview,
    onApply: apply,
    onCheck: check,
  };
}
