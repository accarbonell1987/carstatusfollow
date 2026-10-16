'use client';

import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Label,
  Textarea,
} from '@core/ui';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import type { ReactNode, SyntheticEvent } from 'react';

import {
  EMPTY_STAGE_FORM,
  isRepairJobFormComplete,
  type RepairJobFormData,
  type StageFormData,
} from '../repair-jobs.types';

interface RepairJobFormDialogProps {
  open: boolean;
  formData: RepairJobFormData;
  isSaving: boolean;
  /** The vehicle picker, built by the page so this dialog stays presentational. */
  vehiclePicker: ReactNode;
  onFormChange: (formData: RepairJobFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** Opens a repair with its planned stages. Notes and dates per stage are added later. */
export function RepairJobFormDialog({
  open,
  formData,
  isSaving,
  vehiclePicker,
  onFormChange,
  onSubmit,
  onClose,
}: RepairJobFormDialogProps) {
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const setStage = (index: number, stage: StageFormData) => {
    onFormChange({
      ...formData,
      stages: formData.stages.map((current, position) => (position === index ? stage : current)),
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Nueva reparación</DialogTitle>
            <DialogDescription>
              Un trabajo largo dividido en etapas. Cada etapa tiene su orden, que abrís cuando
              arranca.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="repair-vehicle">Vehículo</FieldLabel>
              {vehiclePicker}
            </Field>
            <Field>
              <FieldLabel htmlFor="repair-title">Qué se repara</FieldLabel>
              <Input
                id="repair-title"
                value={formData.title}
                maxLength={200}
                placeholder="Motor: cigüeñal fundido"
                onChange={(event) => {
                  onFormChange({ ...formData, title: event.target.value });
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="repair-summary">Explicación para el cliente</FieldLabel>
              <Textarea
                id="repair-summary"
                rows={2}
                value={formData.summary}
                placeholder="Hay que desarmar el motor, rectificar el cigüeñal y volver a armarlo."
                onChange={(event) => {
                  onFormChange({ ...formData, summary: event.target.value });
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="repair-end">Entrega estimada</FieldLabel>
              <Input
                id="repair-end"
                type="date"
                value={formData.estimatedEndDate}
                onChange={(event) => {
                  onFormChange({ ...formData, estimatedEndDate: event.target.value });
                }}
              />
            </Field>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">Etapas</legend>
              {formData.stages.map((stage, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[1.5rem_1fr_8rem_auto] items-center gap-2"
                >
                  <span className="text-muted-foreground text-right text-xs tabular-nums">
                    {index + 1}.
                  </span>
                  <Input
                    aria-label={`Etapa ${String(index + 1)}`}
                    value={stage.title}
                    maxLength={200}
                    placeholder="Desarme del motor"
                    onChange={(event) => {
                      setStage(index, { ...stage, title: event.target.value });
                    }}
                  />
                  <Input
                    aria-label={`Monto estimado de la etapa ${String(index + 1)}`}
                    inputMode="decimal"
                    value={stage.estimatedAmount}
                    placeholder="Monto est."
                    onChange={(event) => {
                      setStage(index, { ...stage, estimatedAmount: event.target.value });
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Quitar la etapa ${String(index + 1)}`}
                    disabled={formData.stages.length === 1}
                    onClick={() => {
                      onFormChange({
                        ...formData,
                        stages: formData.stages.filter((_, position) => position !== index),
                      });
                    }}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => {
                  onFormChange({ ...formData, stages: [...formData.stages, EMPTY_STAGE_FORM] });
                }}
              >
                <PlusIcon />
                Agregar etapa
              </Button>
            </fieldset>
            <div className="flex items-center gap-2">
              <Checkbox
                id="repair-costs-visible"
                checked={formData.areCostsVisible}
                onCheckedChange={(checked) => {
                  onFormChange({ ...formData, areCostsVisible: checked === true });
                }}
              />
              <Label htmlFor="repair-costs-visible">
                Mostrarle los costos al cliente en el portal
              </Label>
            </div>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isRepairJobFormComplete(formData)}>
              {isSaving ? 'Abriendo…' : 'Abrir reparación'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
