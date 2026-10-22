'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { toOpenOrderForm, type OpenOrderFormData } from '../service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage, MAX_INTAKE_PHOTOS, preparePhoto } from '@/shared';
import type { AssistantSettings } from '@/types/entities';

/**
 * "Recepción con IA": what the person writes or dictates and the photos they take go to the
 * assistant, and its draft comes back as the open-order form, ready to review.
 */
export function useIntakeAssistant(onDraft: (form: OpenOrderFormData) => void) {
  const { assistant } = useDomainServices();
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<AssistantSettings | null>(null);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [isPreparing, setIsPreparing] = useState(false);

  const open = () => {
    setIsOpen(true);
    // Read each time: the owner may have just loaded the key in another tab.
    assistant
      .getSettings()
      .then(setSettings)
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      });
  };

  const close = () => {
    setIsOpen(false);
    setText('');
    setPhotos([]);
  };

  const addPhotos = (files: File[]) => {
    setPhotos((current) => [...current, ...files].slice(0, MAX_INTAKE_PHOTOS));
  };

  const removePhoto = (index: number) => {
    setPhotos((current) => current.filter((_photo, position) => position !== index));
  };

  const prepare = async () => {
    setIsPreparing(true);
    try {
      const prepared = await Promise.all(photos.map((file) => preparePhoto(file, false)));
      const draft = await assistant.createDraft({ text, photos: prepared });
      close();
      onDraft(toOpenOrderForm(draft, prepared));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsPreparing(false);
    }
  };

  return {
    isOpen,
    /** Null while it loads. */
    isConfigured: settings?.isConfigured ?? null,
    text,
    photos,
    isPreparing,
    open,
    close,
    setText,
    addPhotos,
    removePhoto,
    prepare,
  };
}
