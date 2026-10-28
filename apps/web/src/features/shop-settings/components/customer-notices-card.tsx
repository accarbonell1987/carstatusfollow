'use client';

import {
  Button,
  CardContent,
  Checkbox,
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Switch,
} from '@core/ui';
import { SaveIcon } from 'lucide-react';

import { noticeStatuses, noticeStatusLabels } from '@/shared';
import { FormActions, CollapsibleCard } from '@/shared/components';
import type { CustomerNoticeSettings, NoticeStatus } from '@/types/entities';

interface CustomerNoticesCardProps {
  formData: CustomerNoticeSettings;
  isDirty: boolean;
  isSaving: boolean;
  /** Missing for anyone but the owner: they see the rules without changing them. */
  onFormChange?: ((formData: CustomerNoticeSettings) => void) | undefined;
  onSubmit: () => void;
}

/** Whether new orders email the customer, and which status changes do. */
export function CustomerNoticesCard({
  formData,
  isDirty,
  isSaving,
  onFormChange,
  onSubmit,
}: CustomerNoticesCardProps) {
  const isReadOnly = !onFormChange;

  const handleStatusChange = (status: NoticeStatus, isChecked: boolean) => {
    const statuses = isChecked
      ? noticeStatuses.filter((each) => each === status || formData.statuses.includes(each))
      : formData.statuses.filter((each) => each !== status);
    onFormChange?.({ ...formData, statuses });
  };

  return (
    <CollapsibleCard
      title="Avisos al cliente"
      description="Mails que recibe el cliente cuando su orden cambia de estado. Cada orden puede apagarlos o prenderlos, y desde la orden siempre podés mandar un aviso a pedido."
      summary={
        formData.statuses.length === 0
          ? 'Ningún cambio de estado manda mail'
          : `Mandan mail: ${formData.statuses.map((status) => noticeStatusLabels[status]).join(', ')}`
      }
    >
      <CardContent>
        <FieldGroup>
          <Field orientation="horizontal">
            <Switch
              id="notices-default"
              checked={formData.isOnByDefault}
              disabled={isReadOnly || isSaving}
              onCheckedChange={(checked) => {
                onFormChange?.({ ...formData, isOnByDefault: checked });
              }}
            />
            <FieldLabel htmlFor="notices-default">
              Avisar automáticamente en órdenes nuevas
            </FieldLabel>
          </Field>
          <FieldSet>
            <FieldLegend variant="label">Avisar cuando la orden pasa a</FieldLegend>
            {noticeStatuses.map((status) => (
              <Field key={status} orientation="horizontal">
                <Checkbox
                  id={`notices-status-${status}`}
                  checked={formData.statuses.includes(status)}
                  disabled={isReadOnly || isSaving}
                  onCheckedChange={(checked) => {
                    handleStatusChange(status, checked === true);
                  }}
                />
                <FieldLabel htmlFor={`notices-status-${status}`}>
                  {noticeStatusLabels[status]}
                </FieldLabel>
              </Field>
            ))}
          </FieldSet>
          {isReadOnly ? null : (
            <FormActions>
              <Button onClick={onSubmit} disabled={!isDirty || isSaving}>
                <SaveIcon />
                {isSaving ? 'Guardando…' : 'Guardar avisos'}
              </Button>
            </FormActions>
          )}
        </FieldGroup>
      </CardContent>
    </CollapsibleCard>
  );
}
