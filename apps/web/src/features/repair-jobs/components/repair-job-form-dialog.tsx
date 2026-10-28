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
} from '@core/ui';
import { PlusIcon, XIcon } from 'lucide-react';
import type { ReactNode, SyntheticEvent } from 'react';

import {
  isRepairJobFormComplete,
  type RepairJobFormData,
  type RepairTemplate,
} from '../repair-jobs.types';

import { StageListEditor } from './stage-list-editor';
import { TemplatePicker } from './template-picker';

import { DictatedInput, DictatedTextarea } from '@/shared/components';

interface RepairJobFormDialogProps {
  open: boolean;
  formData: RepairJobFormData;
  isSaving: boolean;
  /** The shop's currency: the price field's decimals and symbol. */
  currency: string;
  /** The vehicle picker, built by the page so this dialog stays presentational. */
  vehiclePicker: ReactNode;
  /** The shop's templates; picking one fills the title, explanation and stages. */
  templates: RepairTemplate[];
  onTemplatePick: (template: RepairTemplate) => void;
  onFormChange: (formData: RepairJobFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** Opens a repair with its planned stages. Notes and dates per stage are added later. */
export function RepairJobFormDialog({
  open,
  formData,
  isSaving,
  currency,
  vehiclePicker,
  templates,
  onTemplatePick,
  onFormChange,
  onSubmit,
  onClose,
}: RepairJobFormDialogProps) {
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Nueva reparación</DialogTitle>
            <DialogDescription>
              Un trabajo largo dividido en etapas. Cada etapa tiene su orden, que abrís cuando
              arranca.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            {templates.length > 0 ? (
              <TemplatePicker templates={templates} onPick={onTemplatePick} />
            ) : null}
            <Field>
              <FieldLabel htmlFor="repair-vehicle">Vehículo</FieldLabel>
              {vehiclePicker}
            </Field>
            <Field>
              <FieldLabel htmlFor="repair-title">Qué se repara</FieldLabel>
              <DictatedInput
                id="repair-title"
                value={formData.title}
                maxLength={200}
                placeholder="Motor: cigüeñal fundido"
                onChange={(value) => {
                  onFormChange({ ...formData, title: value });
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="repair-summary">Explicación para el cliente</FieldLabel>
              <DictatedTextarea
                id="repair-summary"
                rows={2}
                value={formData.summary}
                placeholder="Hay que desarmar el motor, rectificar el cigüeñal y volver a armarlo."
                onChange={(value) => {
                  onFormChange({ ...formData, summary: value });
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
            <StageListEditor
              stages={formData.stages}
              currency={currency}
              onChange={(stages) => {
                onFormChange({ ...formData, stages });
              }}
            />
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
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isRepairJobFormComplete(formData)}>
              <PlusIcon />
              {isSaving ? 'Abriendo…' : 'Abrir reparación'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
