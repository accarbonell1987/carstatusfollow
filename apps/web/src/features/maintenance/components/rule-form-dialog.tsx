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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { validateRuleForm, type RuleFormData, type ServiceType } from '../maintenance.types';

import { useSubmitAttempt, vehicleTypeLabels } from '@/shared';
import { NumberInput } from '@/shared/components';

interface RuleFormDialogProps {
  open: boolean;
  isEditing: boolean;
  formData: RuleFormData;
  serviceTypes: ServiceType[];
  isSaving: boolean;
  onFormChange: (formData: RuleFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function RuleFormDialog({
  open,
  isEditing,
  formData,
  serviceTypes,
  isSaving,
  onFormChange,
  onSubmit,
  onClose,
}: RuleFormDialogProps) {
  const { errors, submit } = useSubmitAttempt(open, validateRuleForm(formData));
  const setField = <K extends keyof RuleFormData>(key: K, value: RuleFormData[K]) => {
    onFormChange({ ...formData, [key]: value });
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, {
      serviceTypeId: 'rule-service',
      everyDistance: 'rule-distance',
      everyMonths: 'rule-months',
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form noValidate onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar plan' : 'Nuevo plan'}</DialogTitle>
            <DialogDescription>
              Cuando se termina una orden con este service, se programa el próximo. Vence por lo que
              llegue primero.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="rule-service" required>
                Service
              </FieldLabel>
              <Select
                value={formData.serviceTypeId}
                onValueChange={(value) => {
                  setField('serviceTypeId', value);
                }}
              >
                <SelectTrigger id="rule-service" aria-invalid={!!errors.serviceTypeId}>
                  <SelectValue placeholder="Elegí un service del catálogo" />
                </SelectTrigger>
                <SelectContent>
                  {serviceTypes.map((serviceType) => (
                    <SelectItem key={serviceType.id} value={serviceType.id}>
                      {serviceType.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError>{errors.serviceTypeId}</FieldError>
              {serviceTypes.length === 0 ? (
                <FieldDescription>
                  No hay servicios en el catálogo. Cargalos primero en Servicios.
                </FieldDescription>
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="rule-vehicle-type">Para</FieldLabel>
              <Select
                value={formData.vehicleType}
                onValueChange={(value) => {
                  setField('vehicleType', value as RuleFormData['vehicleType']);
                }}
              >
                <SelectTrigger id="rule-vehicle-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los vehículos</SelectItem>
                  {Object.entries(vehicleTypeLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>
                Un plan para un tipo de vehículo gana sobre el de todos.
              </FieldDescription>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="rule-distance">Cada (km)</FieldLabel>
                <NumberInput
                  id="rule-distance"
                  aria-invalid={!!errors.everyDistance}
                  value={formData.everyDistance}
                  onChange={(value) => {
                    setField('everyDistance', value);
                  }}
                  placeholder="10.000"
                />
                <FieldDescription>Máximo 1.000.000 km.</FieldDescription>
                <FieldError>{errors.everyDistance}</FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor="rule-months">Cada (meses)</FieldLabel>
                <Input
                  id="rule-months"
                  aria-invalid={!!errors.everyMonths}
                  inputMode="numeric"
                  value={formData.everyMonths}
                  onChange={(event) => {
                    setField('everyMonths', event.target.value);
                  }}
                  placeholder="6"
                />
                <FieldDescription>Máximo 120 meses.</FieldDescription>
                <FieldError>{errors.everyMonths}</FieldError>
              </Field>
            </div>
            <FieldDescription>
              Completá uno o los dos. En maquinaria los km se cuentan como horas de motor.
            </FieldDescription>
            <Field orientation="horizontal">
              <Switch
                id="rule-active"
                checked={formData.active}
                onCheckedChange={(checked) => {
                  setField('active', checked);
                }}
              />
              <FieldLabel htmlFor="rule-active">Activo</FieldLabel>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              <SaveIcon />
              {isSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
