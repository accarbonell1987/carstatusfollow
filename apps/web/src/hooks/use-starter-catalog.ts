'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from './use-domain-services';

import { describeStarterCatalogResult, getErrorMessage } from '@/shared';
import type { StarterCatalogSummary } from '@/types/entities';

interface UseStarterCatalogOptions {
  /** Refreshes the screen's list once the catalog is in. */
  onLoaded: () => Promise<void> | void;
}

/**
 * Previewing and loading the suggested catalog. Services, parts, plans and repair templates all offer it, so
 * it lives here and not in one of those features.
 */
export function useStarterCatalog({ onLoaded }: UseStarterCatalogOptions) {
  const { catalog } = useDomainServices();
  const [isOpen, setIsOpen] = useState(false);
  const [preview, setPreview] = useState<StarterCatalogSummary | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const open = async () => {
    setIsOpen(true);
    setPreview(null);
    setErrorMessage(null);
    setIsPreviewing(true);
    try {
      setPreview(await catalog.previewStarterCatalog());
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsPreviewing(false);
    }
  };

  const close = () => {
    // It stays open while loading, so the disabled button keeps showing the load is running.
    if (!isLoading) {
      setIsOpen(false);
    }
  };

  const load = async () => {
    if (isLoading) {
      return;
    }
    setIsLoading(true);
    try {
      const result = await catalog.loadStarterCatalog();
      toast.success(describeStarterCatalogResult(result));
      setIsOpen(false);
      await onLoaded();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  // Shaped like StarterCatalogButton's props, so each screen spreads it as is.
  return {
    isOpen,
    preview,
    isPreviewing,
    errorMessage,
    isLoading,
    onOpen: () => {
      void open();
    },
    onClose: close,
    onConfirm: () => {
      void load();
    },
  };
}
