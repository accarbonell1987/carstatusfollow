'use client';

import {
  Alert,
  AlertDescription,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldGroup,
  FieldLabel,
  Spinner,
  ToggleGroup,
  ToggleGroupItem,
} from '@core/ui';
import { SendIcon, XIcon } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';

import {
  feedbackKindLabels,
  feedbackKinds,
  MAX_FEEDBACK_LENGTH,
  type FeedbackFormData,
} from '../feedback';

import { DictatedTextarea } from './dictated-textarea';
import { PhotoPickerButton } from './photo-picker-button';
import { Scene } from './scene';

import type { FeedbackKind } from '@/types/entities';

interface FeedbackDialogProps {
  open: boolean;
  /** The comment went through: the dialog thanks them instead of showing the form. */
  isDone: boolean;
  isSending: boolean;
  errorMessage: string | null;
  onSubmit: (form: FeedbackFormData) => void;
  onClose: () => void;
}

const emptyForm: FeedbackFormData = { kind: 'problem', message: '', screenshot: null };

const placeholders: Record<FeedbackKind, string> = {
  problem:
    'Contanos qué hiciste y qué pasó. Ej.: “Quise agregar una foto a la orden y no hizo nada.”',
  idea: 'Ej.: “Estaría bueno poder filtrar las órdenes por asesor.”',
  praise: 'Ej.: “El tablero me ahorra un montón de llamadas.”',
};

/**
 * A comment about CarStatus itself, the same for staff and customers. It goes to the people
 * who build it, not to the shop, and says so, so nobody uses it to ask for their car.
 */
export function FeedbackDialog({
  open,
  isDone,
  isSending,
  errorMessage,
  onSubmit,
  onClose,
}: FeedbackDialogProps) {
  const [form, setForm] = useState<FeedbackFormData>(emptyForm);

  const handleClose = () => {
    setForm(emptyForm);
    onClose();
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(form);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          handleClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        {isDone ? (
          <div className="flex flex-col items-center gap-2 py-2 text-center">
            <Scene illustration="all-done" className="h-36 w-44" />
            <DialogTitle>¡Gracias por contarnos!</DialogTitle>
            <DialogDescription>
              Lo leemos todo. Si nos dejaste tu email, te respondemos por ahí.
            </DialogDescription>
            <Button className="mt-4" onClick={handleClose}>
              Cerrar
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Enviar comentario</DialogTitle>
              <DialogDescription>
                Le llega al equipo que hace CarStatus, no al taller. Contanos lo que no anda, lo que
                falta o lo que te gusta.
              </DialogDescription>
            </DialogHeader>
            <FieldGroup className="py-4">
              {errorMessage ? (
                <Alert variant="destructive">
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              ) : null}
              <Field>
                <FieldLabel id="feedback-kind-label">¿Qué nos querés contar?</FieldLabel>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  aria-labelledby="feedback-kind-label"
                  value={form.kind}
                  onValueChange={(value) => {
                    if (value) {
                      setForm({ ...form, kind: value as FeedbackKind });
                    }
                  }}
                  className="w-full flex-wrap"
                >
                  {feedbackKinds.map((kind) => (
                    <ToggleGroupItem key={kind} value={kind} className="flex-1">
                      {feedbackKindLabels[kind]}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>
              <Field>
                <FieldLabel htmlFor="feedback-message">Tu comentario</FieldLabel>
                <DictatedTextarea
                  id="feedback-message"
                  rows={5}
                  maxLength={MAX_FEEDBACK_LENGTH}
                  placeholder={placeholders[form.kind]}
                  value={form.message}
                  onChange={(value) => {
                    setForm({ ...form, message: value });
                  }}
                  required
                />
              </Field>
              <Field>
                <FieldLabel>Captura de pantalla (opcional)</FieldLabel>
                {form.screenshot ? (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">{form.screenshot.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Quitar la captura"
                      onClick={() => {
                        setForm({ ...form, screenshot: null });
                      }}
                    >
                      <XIcon />
                    </Button>
                  </div>
                ) : (
                  <div>
                    <PhotoPickerButton
                      label="Adjuntar captura"
                      isDisabled={isSending}
                      onPick={(files) => {
                        setForm({ ...form, screenshot: files[0] ?? null });
                      }}
                    />
                  </div>
                )}
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>
                <XIcon />
                Cancelar
              </Button>
              <Button type="submit" disabled={isSending || form.message.trim() === ''}>
                {isSending ? <Spinner /> : <SendIcon />}
                Enviar
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
