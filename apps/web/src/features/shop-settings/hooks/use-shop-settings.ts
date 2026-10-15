'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { toShopContact, toShopFormData, type ShopFormData } from '../shop-settings.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** Loads the shop's profile into the form and saves it back. */
export function useShopSettings() {
  const { shop } = useDomainServices();
  const [formData, setFormData] = useState<ShopFormData | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    shop
      .getShop()
      .then((current) => {
        setFormData(toShopFormData(current));
      })
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      });
  }, [shop]);

  const contact = formData ? toShopContact(formData) : null;

  const save = async () => {
    if (!contact) {
      return;
    }
    setIsSaving(true);
    try {
      setFormData(toShopFormData(await shop.updateContact(contact)));
      toast.success('Datos del taller guardados.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    formData,
    /** The point the map shows, once the box holds a valid one. */
    location: contact?.location ?? null,
    isValid: contact !== null,
    isSaving,
    setFormData,
    save,
  };
}
