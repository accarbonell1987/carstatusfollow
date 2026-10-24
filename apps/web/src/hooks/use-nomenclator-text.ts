'use client';

import { useEffect, useSyncExternalStore } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import type { DomainServices } from '@/services';
import {
  applyNomenclators,
  DEFAULT_NOMENCLATOR_TEXTS,
  type NomenclatorCodes,
  type NomenclatorGroupCode,
  type NomenclatorTexts,
} from '@/shared';

// One copy for the whole app, read once per page load: the texts barely change.
let texts: NomenclatorTexts = DEFAULT_NOMENCLATOR_TEXTS;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function loadOnce(service: DomainServices['nomenclators']): void {
  loading ??= service
    .listGroups()
    .then((groups) => {
      texts = applyNomenclators(DEFAULT_NOMENCLATOR_TEXTS, groups);
      listeners.forEach((listener) => {
        listener();
      });
    })
    .catch(() => {
      // The built-in texts stay; badges never fail because the table did not answer.
    });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getTexts = () => texts;

/** The short text of a state, from the nomenclator table once it answers. */
export function useNomenclatorText<Group extends NomenclatorGroupCode>(
  group: Group,
  code: NomenclatorCodes[Group]
): string {
  const { nomenclators } = useDomainServices();
  useEffect(() => {
    loadOnce(nomenclators);
  }, [nomenclators]);
  const current = useSyncExternalStore(subscribe, getTexts, getTexts);
  return current[group][code];
}
