'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';

import {
  describePriceChangeResult,
  EMPTY_PRICE_CHANGE_FORM,
  readPriceChange,
  type PriceChangeForm,
} from '../price-change';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { PartPriceChangePreview, PartPriceChangeRequest } from '@/types/entities';

interface UsePriceChangeOptions {
  /** Refreshes the list after trying to apply, whether or not it worked. */
  onSettled: () => Promise<void> | void;
}

/** Raising or lowering the reference prices by a percentage: preview first, then apply. */
export function usePriceChange({ onSettled }: UsePriceChangeOptions) {
  const { parts } = useDomainServices();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState<PriceChangeForm>(EMPTY_PRICE_CHANGE_FORM);
  const [brands, setBrands] = useState<string[]>([]);
  // Kept with the request it answers, so what is applied is what was shown.
  const [previewed, setPreviewed] = useState<{
    request: PartPriceChangeRequest;
    preview: PartPriceChangePreview;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  // A second click can land before React disables the button.
  const isBusy = useRef(false);

  const open = async () => {
    setForm(EMPTY_PRICE_CHANGE_FORM);
    setPreviewed(null);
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
      setPreviewed(null);
      setErrorMessage(getErrorMessage(error));
    } finally {
      isBusy.current = false;
      setIsRunning(false);
    }
  };

  const preview = () => {
    const result = readPriceChange(form);
    if ('error' in result) {
      setErrorMessage(result.error);
      return;
    }
    const { request } = result;
    void run(setIsPreviewing, async () => {
      setPreviewed({ request, preview: await parts.previewPriceChange(request) });
    });
  };

  const apply = () => {
    if (!previewed) {
      return;
    }
    void run(setIsApplying, async () => {
      try {
        const { changed } = await parts.applyPriceChange({
          ...previewed.request,
          previewToken: previewed.preview.previewToken,
        });
        toast.success(describePriceChangeResult(changed));
        setIsOpen(false);
      } finally {
        // Also after a refusal: it usually means the list on screen is out of date.
        await onSettled();
      }
    });
  };

  // Shaped like PriceChangeDialog's props, so the page spreads it as is.
  return {
    isOpen,
    form,
    brands,
    preview: previewed?.preview ?? null,
    errorMessage,
    isPreviewing,
    isApplying,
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
  };
}
