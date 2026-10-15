'use client';

import { useDebouncedValue } from '@core/core/react';
import { useCallback, useEffect, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import type { VehicleType } from '@/types/entities';

const SUGGESTION_DEBOUNCE_MS = 250;

interface VehicleSuggestionsInput {
  type: VehicleType;
  make: string;
  model: string;
  /** Only while the form is open: a closed dialog asks nothing. */
  isEnabled: boolean;
}

/**
 * Make and model suggestions for the vehicle form, from the catalog and the shop's own
 * vehicles. Models follow the make and type typed so far. Suggestions are a convenience:
 * if a request fails the list is just empty and the inputs still take any text.
 */
export function useVehicleSuggestions({ type, make, model, isEnabled }: VehicleSuggestionsInput) {
  const { vehicleCatalog } = useDomainServices();
  const makeSearch = useDebouncedValue(make.trim(), SUGGESTION_DEBOUNCE_MS);
  const modelSearch = useDebouncedValue(model.trim(), SUGGESTION_DEBOUNCE_MS);

  const loadMakes = useCallback(
    () => vehicleCatalog.getMakeSuggestions({ type, search: makeSearch }),
    [vehicleCatalog, type, makeSearch]
  );
  const loadModels = useCallback(
    () => vehicleCatalog.getModelSuggestions({ make: makeSearch, type, search: modelSearch }),
    [vehicleCatalog, type, makeSearch, modelSearch]
  );

  return {
    makeSuggestions: useSuggestionList(isEnabled ? loadMakes : null),
    // Without a make there is nothing to filter models by.
    modelSuggestions: useSuggestionList(isEnabled && makeSearch !== '' ? loadModels : null),
  };
}

/** The names `load` returns, kept until the next load; a stale answer never overwrites a newer one. */
function useSuggestionList(load: (() => Promise<string[]>) | null): string[] {
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    if (!load) {
      setNames([]);
      return;
    }
    let isCurrent = true;

    const loadNames = async () => {
      try {
        const loaded = await load();
        if (isCurrent) {
          setNames(loaded);
        }
      } catch {
        if (isCurrent) {
          setNames([]);
        }
      }
    };

    void loadNames();

    return () => {
      isCurrent = false;
    };
  }, [load]);

  return names;
}
