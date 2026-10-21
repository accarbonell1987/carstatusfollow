'use client';

import { useState } from 'react';

import { getErrorMessage, shrinkPhoto, type FeedbackFormData } from '@/shared';
import type { FeedbackInput, FeedbackReceipt } from '@/types/entities';

/**
 * The comment dialog from either side: staff send with `feedback.send`, customers with
 * `portal.sendFeedback`. It adds the screen they were on and shrinks the screenshot, so
 * neither caller has to; spread `dialogProps` on FeedbackDialog.
 */
export function useFeedbackDialog(send: (input: FeedbackInput) => Promise<FeedbackReceipt>) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (form: FeedbackFormData) => {
    setIsSending(true);
    setErrorMessage(null);
    try {
      await send({
        kind: form.kind,
        message: form.message.trim(),
        page: window.location.pathname,
        screenshot: form.screenshot ? await shrinkPhoto(form.screenshot) : null,
      });
      setIsDone(true);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSending(false);
    }
  };

  return {
    openDialog: () => {
      setIsOpen(true);
    },
    dialogProps: {
      open: isOpen,
      isDone,
      isSending,
      errorMessage,
      onSubmit: (form: FeedbackFormData) => {
        void handleSubmit(form);
      },
      // Closing also clears the thanks, so the next comment starts from an empty form.
      onClose: () => {
        setIsOpen(false);
        setIsDone(false);
        setErrorMessage(null);
      },
    },
  };
}
