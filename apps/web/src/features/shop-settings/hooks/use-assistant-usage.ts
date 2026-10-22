'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { AssistantUsage } from '@/types/entities';

/** The periods the owner can look back on, in days. */
export const usagePeriods = [7, 30, 90] as const;
export type UsagePeriod = (typeof usagePeriods)[number];

/** What the reception assistant did for the shop; only read for the owner. */
export function useAssistantUsage(isEnabled: boolean) {
  const { assistant } = useDomainServices();
  const [days, setDays] = useState<UsagePeriod>(30);
  const [usage, setUsage] = useState<AssistantUsage | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    let isCurrent = true;
    setIsLoading(true);
    assistant
      .getUsage(days)
      .then((current) => {
        if (isCurrent) {
          setUsage(current);
        }
      })
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [assistant, days, isEnabled]);

  return { usage, days, setDays, isLoading };
}
