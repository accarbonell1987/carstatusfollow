'use client';

import {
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
  Tabs,
  TabsList,
  TabsTrigger,
} from '@core/ui';
import { LinkIcon, XIcon } from 'lucide-react';
import type { ReactNode, SyntheticEvent } from 'react';

import type { RepairStage } from '../repair-jobs.types';

import { NumberInput } from '@/shared/components';

export type StageOrderMode = 'new' | 'existing';

interface StageOrderDialogProps {
  stage: RepairStage | null;
  mode: StageOrderMode;
  odometerIn: string;
  isOdometerValid: boolean;
  /** Whether an existing order is picked, for the link mode. */
  hasPickedOrder: boolean;
  isSaving: boolean;
  /** The picker of this vehicle's orders, built by the page so this dialog stays presentational. */
  orderPicker: ReactNode;
  onModeChange: (mode: StageOrderMode) => void;
  onOdometerChange: (odometerIn: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** Starts a stage: a new order on the repair's vehicle, or one opened before. */
export function StageOrderDialog({
  stage,
  mode,
  odometerIn,
  isOdometerValid,
  hasPickedOrder,
  isSaving,
  orderPicker,
  onModeChange,
  onOdometerChange,
  onSubmit,
  onClose,
}: StageOrderDialogProps) {
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };
  const isReady = mode === 'new' ? isOdometerValid : hasPickedOrder;

  return (
    <Dialog
      open={stage !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Orden de la etapa</DialogTitle>
            <DialogDescription>
              {stage?.title}. La etapa avanza con la orden: cuando la terminás, la etapa queda
              hecha.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Tabs
              value={mode}
              onValueChange={(value) => {
                onModeChange(value as StageOrderMode);
              }}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="new">Abrir una nueva</TabsTrigger>
                <TabsTrigger value="existing">Usar una abierta antes</TabsTrigger>
              </TabsList>
            </Tabs>
            {mode === 'new' ? (
              <Field>
                <FieldLabel htmlFor="stage-order-odometer">Kilometraje al ingresar</FieldLabel>
                <NumberInput
                  id="stage-order-odometer"
                  value={odometerIn}
                  onChange={(value) => {
                    onOdometerChange(value);
                  }}
                />
              </Field>
            ) : (
              <Field>
                <FieldLabel htmlFor="stage-order-existing">Orden del vehículo</FieldLabel>
                {orderPicker}
              </Field>
            )}
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isReady}>
              <LinkIcon />
              {isSaving ? 'Guardando…' : mode === 'new' ? 'Abrir orden' : 'Vincular orden'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
