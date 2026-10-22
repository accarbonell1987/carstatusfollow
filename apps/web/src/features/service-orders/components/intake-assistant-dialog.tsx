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
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Spinner,
  Textarea,
} from '@core/ui';
import { XIcon } from 'lucide-react';
import Link from 'next/link';
import type { SyntheticEvent } from 'react';

import { MAX_INTAKE_PHOTOS, MAX_INTAKE_TEXT_LENGTH, routes } from '@/shared';
import { PhotoPickerButton } from '@/shared/components';

interface IntakeAssistantDialogProps {
  open: boolean;
  /** Null while it loads. */
  isConfigured: boolean | null;
  /** The owner loads the key; anyone else is told to ask them. */
  canConfigure: boolean;
  text: string;
  photos: readonly File[];
  isPreparing: boolean;
  onTextChange: (text: string) => void;
  onAddPhotos: (files: File[]) => void;
  onRemovePhoto: (index: number) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** Tells the assistant what the vehicle comes for; its draft opens as a new order to review. */
export function IntakeAssistantDialog({
  open,
  isConfigured,
  canConfigure,
  text,
  photos,
  isPreparing,
  onTextChange,
  onAddPhotos,
  onRemovePhoto,
  onSubmit,
  onClose,
}: IntakeAssistantDialogProps) {
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };
  const isEmpty = text.trim() === '' && photos.length === 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen && !isPreparing) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Recepción con IA</DialogTitle>
            <DialogDescription>
              Contá qué trae el vehículo y sacale fotos al tablero, la patente y los golpes. El
              asistente arma la orden y vos la revisás antes de abrirla.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            {isConfigured === false ? (
              <Alert>
                <AlertDescription>
                  {canConfigure ? (
                    <>
                      Para usarlo, cargá la clave de Claude del taller en{' '}
                      <Link href={routes.shopSettings} className="underline">
                        Taller → Asistente
                      </Link>
                      .
                    </>
                  ) : (
                    'Todavía no está prendido: el dueño tiene que cargar la clave de Claude en Taller → Asistente.'
                  )}
                </AlertDescription>
              </Alert>
            ) : null}
            <Field>
              <FieldLabel htmlFor="intake-text">Qué trae el vehículo</FieldLabel>
              <Textarea
                id="intake-text"
                rows={5}
                maxLength={MAX_INTAKE_TEXT_LENGTH}
                value={text}
                disabled={isPreparing}
                placeholder="Ej.: Hilux blanca de Ana, ABC 123. Pide cambio de aceite y filtro, dice que hace ruido al frenar. Tiene un raspón en la puerta trasera."
                onChange={(event) => {
                  onTextChange(event.target.value);
                }}
              />
              <FieldDescription>
                Podés dictarlo con el micrófono del teclado del celular.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel>Fotos (hasta {MAX_INTAKE_PHOTOS})</FieldLabel>
              {photos.length > 0 ? (
                <ul className="flex flex-col gap-1 text-sm">
                  {photos.map((photo, index) => (
                    <li key={`${photo.name}-${String(index)}`} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate">{photo.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Quitar ${photo.name}`}
                        disabled={isPreparing}
                        onClick={() => {
                          onRemovePhoto(index);
                        }}
                      >
                        <XIcon />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {photos.length < MAX_INTAKE_PHOTOS ? (
                <div>
                  <PhotoPickerButton
                    label="Agregar fotos"
                    isDisabled={isPreparing}
                    onPick={onAddPhotos}
                  />
                </div>
              ) : null}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isPreparing}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPreparing || isEmpty || isConfigured !== true}>
              {isPreparing ? <Spinner /> : null}
              {isPreparing ? 'Armando la orden…' : 'Armar la orden'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
