'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { CustomerNotice } from '@/types/entities';

/** The emails an order sent the customer, and the button that sends one now. */
export function useOrderNotices(orderId: string) {
  const { serviceOrders } = useDomainServices();
  const [notices, setNotices] = useState<CustomerNotice[]>([]);
  const [isSending, setIsSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setNotices(await serviceOrders.listNotices(orderId));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, [serviceOrders, orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  const send = async () => {
    setIsSending(true);
    try {
      const sent = await serviceOrders.sendNotice(orderId);
      setNotices((current) => [sent, ...current]);
      toast.success(`Aviso enviado a ${sent.recipient}.`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSending(false);
    }
  };

  return { notices, isSending, send, reload: load };
}
