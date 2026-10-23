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
  Spinner,
} from '@core/ui';
import { DownloadIcon, LibraryBigIcon, XIcon } from 'lucide-react';

import { describeStarterCatalogPreview, hasStarterCatalogAdditions } from '@/shared';
import type { StarterCatalogSummary } from '@/types/entities';

interface StarterCatalogButtonProps {
  isOpen: boolean;
  preview: StarterCatalogSummary | null;
  isPreviewing: boolean;
  errorMessage: string | null;
  isLoading: boolean;
  onOpen: () => void;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * "Cargar catálogo sugerido" and its confirmation, which says how much it will add before
 * anything is written. Services, parts, plans and repair templates all show it.
 */
export function StarterCatalogButton({
  isOpen,
  preview,
  isPreviewing,
  errorMessage,
  isLoading,
  onOpen,
  onClose,
  onConfirm,
}: StarterCatalogButtonProps) {
  const canConfirm = preview !== null && hasStarterCatalogAdditions(preview) && !isLoading;

  return (
    <>
      <Button variant="outline" onClick={onOpen}>
        <LibraryBigIcon className="mr-2 h-4 w-4" />
        Cargar catálogo sugerido
      </Button>
      <Dialog
        open={isOpen}
        onOpenChange={(isOpenNow) => {
          if (!isOpenNow) {
            onClose();
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cargar catálogo sugerido</DialogTitle>
            <DialogDescription>
              Servicios, repuestos, planes de mantenimiento y plantillas de reparación comunes en
              talleres, sin precio para que pongas los tuyos.
            </DialogDescription>
          </DialogHeader>
          {isPreviewing ? <Spinner className="mx-auto" /> : null}
          {errorMessage ? (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : null}
          {preview ? <p className="text-sm">{describeStarterCatalogPreview(preview)}</p> : null}
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={isLoading}>
              <XIcon />
              Cancelar
            </Button>
            <Button onClick={onConfirm} disabled={!canConfirm}>
              <DownloadIcon />
              {isLoading ? 'Cargando…' : 'Cargar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
