'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { buildDiagnosisApplication, MAX_DIAGNOSIS_LENGTH } from '../diagnosis-suggestion';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type {
  DiagnosisSuggestedItem,
  DiagnosisSuggestion,
  ServiceOrderItemCreate,
} from '@/types/entities';

interface UseDiagnosisAssistantOptions {
  orderId: string;
  /** What the diagnosis box holds right now: it is also what the person dictated. */
  text: string;
  /** The person may change the order; without it the assistant never shows. */
  canWrite: boolean;
  /** Items can be added only while the order is open. */
  canAddItems: boolean;
  /** Saves what the notes box holds, so the API reads the diagnosis the person sees. */
  saveNotes: () => Promise<boolean>;
  /** Puts the accepted text in the diagnosis box and saves it; says whether it was saved. */
  applyDiagnosis: (diagnosis: string) => Promise<boolean>;
  /** Adds one item to the order; says whether it went through. */
  addItem: (item: ServiceOrderItemCreate) => Promise<boolean>;
}

/** What the assistant proposed, as the person is editing it before accepting. */
interface DiagnosisProposal {
  suggestion: DiagnosisSuggestion;
  diagnosis: string;
  includeFindings: boolean;
  items: DiagnosisSuggestedItem[];
  /** Positions of the checked items. */
  selected: number[];
}

const itemCount = (count: number) =>
  count === 1 ? '1 ítem agregado' : `${String(count)} ítems agregados`;

/**
 * "Completar con IA" for the order's diagnosis: asks the assistant, holds its proposal while
 * the person reviews it, and only on accepting saves the text and adds the checked items.
 * Nothing touches the order before that.
 */
export function useDiagnosisAssistant({
  orderId,
  text,
  canWrite,
  canAddItems,
  saveNotes,
  applyDiagnosis,
  addItem,
}: UseDiagnosisAssistantOptions) {
  const { assistant } = useDomainServices();
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [proposal, setProposal] = useState<DiagnosisProposal | null>(null);
  const isBusyRef = useRef(false);

  useEffect(() => {
    let isCurrent = true;
    assistant
      .getSettings()
      .then((settings) => {
        if (isCurrent) {
          setIsConfigured(settings.isConfigured);
        }
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [assistant]);

  const isAvailable = canWrite && isConfigured === true;
  const isTooLong = text.length > MAX_DIAGNOSIS_LENGTH;
  const canRun =
    isAvailable &&
    !isRunning &&
    !isApplying &&
    proposal === null &&
    text.trim() !== '' &&
    !isTooLong;

  const application = proposal
    ? buildDiagnosisApplication({
        diagnosis: proposal.diagnosis,
        findings: proposal.suggestion.findings,
        includeFindings: proposal.includeFindings,
        items: proposal.items,
        selected: proposal.selected,
      })
    : null;

  /** Asks for a proposal; the order stays as it is until the person accepts it. */
  const run = async () => {
    if (!canRun || isBusyRef.current) {
      return;
    }
    isBusyRef.current = true;
    setIsRunning(true);
    try {
      // The API reads the stored diagnosis as context: a failed save only makes it a bit staler,
      // the dictation itself travels in the request.
      await saveNotes().catch(() => false);
      const suggestion = await assistant.dictate('diagnosis', { text, orderId });
      const items = canAddItems ? suggestion.suggestedItems : [];
      setProposal({
        suggestion,
        diagnosis: suggestion.diagnosis,
        includeFindings: true,
        items,
        selected: items.map((_item, index) => index),
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      isBusyRef.current = false;
      setIsRunning(false);
    }
  };

  const update = (changes: Partial<DiagnosisProposal>) => {
    setProposal((current) => (current ? { ...current, ...changes } : current));
  };

  /** Saves the text first, then adds each checked item; one failing never stops the rest. */
  const apply = async () => {
    if (!proposal || !application || application.isTooLong || isBusyRef.current) {
      return;
    }
    isBusyRef.current = true;
    setIsApplying(true);
    try {
      const isSaved = await applyDiagnosis(application.diagnosis).catch(() => false);
      const failed: string[] = [];
      let added = 0;
      for (const item of application.items) {
        const isAdded = await addItem(item).catch(() => false);
        if (isAdded) {
          added += 1;
        } else {
          failed.push(item.description ?? '');
        }
      }
      if (isSaved) {
        toast.success(
          added === 0
            ? 'Diagnóstico actualizado.'
            : `Diagnóstico actualizado y ${itemCount(added)}.`
        );
      } else {
        toast.error('No se pudo guardar el diagnóstico. Quedó en la caja: reintentá desde ahí.');
      }
      if (failed.length > 0) {
        toast.warning(
          `${failed.length === 1 ? 'No se pudo agregar' : 'No se pudieron agregar'}: ${failed.join(', ')}.`
        );
      }
      setProposal(null);
    } finally {
      isBusyRef.current = false;
      setIsApplying(false);
    }
  };

  return {
    /** The shop has the assistant and the person may use it; false while that loads. */
    isAvailable,
    canRun,
    isTooLong,
    isRunning,
    isApplying,
    proposal,
    /** What accepting would do right now; null without a proposal. */
    application,
    run,
    apply,
    dismiss: () => {
      if (!isBusyRef.current) {
        setProposal(null);
      }
    },
    setDiagnosis: (diagnosis: string) => {
      update({ diagnosis });
    },
    setIncludeFindings: (includeFindings: boolean) => {
      update({ includeFindings });
    },
    toggleItem: (index: number, isSelected: boolean) => {
      setProposal((current) => {
        if (!current) {
          return current;
        }
        const others = current.selected.filter((position) => position !== index);
        return {
          ...current,
          selected: isSelected ? [...others, index].sort((a, b) => a - b) : others,
        };
      });
    },
  };
}
