'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from './use-domain-services';
import { useStaffSession } from './use-staff-session';

import { getErrorMessage } from '@/shared';
import type { PortalLinkShare } from '@/types/entities';

export interface PortalLinkTarget {
  id: string;
  name: string;
  phone: string | null;
}

/**
 * A fresh portal link for a customer, to copy or send by WhatsApp. The customer list and
 * the order screen both offer it.
 */
export function usePortalLink() {
  const { customers } = useDomainServices();
  const { profile } = useStaffSession();
  const [target, setTarget] = useState<PortalLinkTarget | null>(null);
  const [link, setLink] = useState<PortalLinkShare | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const open = async (customer: PortalLinkTarget) => {
    setTarget(customer);
    setLink(null);
    setErrorMessage(null);
    setIsCreating(true);
    try {
      setLink(await customers.createPortalLink(customer.id));
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsCreating(false);
    }
  };

  const close = () => {
    setTarget(null);
  };

  const copy = async () => {
    if (!link) {
      return;
    }
    try {
      await navigator.clipboard.writeText(link.url);
      toast.success('Link copiado.');
    } catch {
      toast.error('No pudimos copiar el link. Seleccionalo y copialo a mano.');
    }
  };

  const message = target && link ? portalLinkMessage(target.name, profile.shop.name, link.url) : '';

  return { target, link, isCreating, errorMessage, message, open, close, copy };
}

function portalLinkMessage(customerName: string, shopName: string, url: string): string {
  const firstName = customerName.split(' ')[0] ?? customerName;
  return `Hola ${firstName}, te escribimos de ${shopName}. Con este link ves el estado de tu vehículo, el historial y los próximos services: ${url}`;
}
