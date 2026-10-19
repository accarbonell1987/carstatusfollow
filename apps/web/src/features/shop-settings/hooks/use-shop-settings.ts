'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { toShopFormData, toShopSettings, type ShopFormData } from '../shop-settings.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useStaffSession } from '@/hooks/use-staff-session';
import { getErrorMessage, shrinkLogo } from '@/shared';
import type { Shop } from '@/types/entities';

/** Loads the shop's profile into the form and saves it back, logo included. */
export function useShopSettings() {
  const { shop: shopService } = useDomainServices();
  const { updateShop } = useStaffSession();
  const [shop, setShop] = useState<Shop | null>(null);
  const [formData, setFormData] = useState<ShopFormData | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isRemovingLogo, setIsRemovingLogo] = useState(false);

  useEffect(() => {
    shopService
      .getShop()
      .then((current) => {
        setShop(current);
        setFormData(toShopFormData(current));
      })
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      });
  }, [shopService]);

  const settings = formData ? toShopSettings(formData) : null;

  /** The header follows the saved shop, so a new name or logo shows without reloading. */
  const applySaved = (saved: Shop) => {
    setShop(saved);
    updateShop(saved);
  };

  const save = async () => {
    if (!settings) {
      return;
    }
    setIsSaving(true);
    try {
      const saved = await shopService.updateSettings(settings);
      applySaved(saved);
      setFormData(toShopFormData(saved));
      toast.success('Datos del taller guardados.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const uploadLogo = async (file: File) => {
    setIsUploadingLogo(true);
    try {
      applySaved(await shopService.uploadLogo(await shrinkLogo(file)));
      toast.success('Logo guardado.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsUploadingLogo(false);
    }
  };

  /** Resolves true once the logo is gone, so the dialog that asked can close. */
  const removeLogo = async (): Promise<boolean> => {
    setIsRemovingLogo(true);
    try {
      applySaved(await shopService.removeLogo());
      toast.success('Logo quitado.');
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      setIsRemovingLogo(false);
    }
  };

  return {
    formData,
    logoUrl: shop?.logoUrl ?? null,
    /** The point the map shows, once the box holds a valid one. */
    location: settings?.location ?? null,
    isValid: settings !== null,
    isSaving,
    isUploadingLogo,
    isRemovingLogo,
    setFormData,
    save,
    uploadLogo,
    removeLogo,
  };
}
