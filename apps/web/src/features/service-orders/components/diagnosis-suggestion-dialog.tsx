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
  FieldLabel,
} from '@core/ui';
import { CheckIcon, XIcon } from 'lucide-react';

import {
  MAX_DIAGNOSIS_LENGTH,
  severityLabels,
  type DiagnosisProposal,
} from '../diagnosis-suggestion';

import { formatMoney, type StatusTone } from '@/shared';
import { DictatedTextarea, StatusBadge } from '@/shared/components';
import type { DiagnosisFindingSeverity } from '@/types/entities';

interface DiagnosisSuggestionDialogProps {
  /** What the assistant proposed; the dialog is open while there is one. */
  proposal: DiagnosisProposal | null;
  /** What the order's diagnosis says now, to compare with the proposal. */
  currentText: string;
  currency: string;
  /** The order is still open: items can be added, so the suggested ones are offered. */
  canAddItems: boolean;
  /** The text, with the findings if they go in, would not fit in the order. */
  isTooLong: boolean;
  isApplying: boolean;
  onDiagnosisChange: (diagnosis: string) => void;
  onIncludeFindingsChange: (isIncluded: boolean) => void;
  onToggleItem: (index: number, isSelected: boolean) => void;
  onApply: () => void;
  onCancel: () => void;
}

const severityTones: Record<DiagnosisFindingSeverity, StatusTone> = {
  urgent: 'danger',
  soon: 'warning',
  monitor: 'neutral',
};

const quantityFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

/**
 * What the assistant proposes for the diagnosis, to read, change and accept: the text, what it
 * found and the jobs and parts it would add. Nothing is saved until "Aplicar".
 */
export function DiagnosisSuggestionDialog({
  proposal,
  currentText,
  currency,
  canAddItems,
  isTooLong,
  isApplying,
  onDiagnosisChange,
  onIncludeFindingsChange,
  onToggleItem,
  onApply,
  onCancel,
}: DiagnosisSuggestionDialogProps) {
  return (
    <Dialog
      open={proposal !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Diagnóstico sugerido</DialogTitle>
          <DialogDescription>
            La IA propone esto a partir de lo que dictaste. Revisalo y cambiá lo que quieras: no se
            guarda nada hasta que apliques.
          </DialogDescription>
        </DialogHeader>
        {proposal ? (
          <div className="flex flex-col gap-5 py-2">
            {currentText.trim() === '' ? null : (
              <section className="flex flex-col gap-1.5" aria-labelledby="diagnosis-current">
                <h3 id="diagnosis-current" className="text-sm font-medium">
                  Lo que dice ahora
                </h3>
                <p className="bg-muted/50 text-muted-foreground rounded-md p-3 text-sm whitespace-pre-wrap">
                  {currentText}
                </p>
              </section>
            )}
            <Field>
              <FieldLabel htmlFor="diagnosis-proposed">Diagnóstico propuesto</FieldLabel>
              <DictatedTextarea
                id="diagnosis-proposed"
                rows={5}
                value={proposal.diagnosis}
                disabled={isApplying}
                onChange={(value) => {
                  onDiagnosisChange(value);
                }}
              />
              {isTooLong ? (
                <p className="text-destructive text-sm" role="alert">
                  Queda más largo de lo que acepta la orden ({String(MAX_DIAGNOSIS_LENGTH)}{' '}
                  caracteres). Acortalo para aplicar.
                </p>
              ) : null}
            </Field>
            {proposal.suggestion.findings.length > 0 ? (
              <section className="flex flex-col gap-2" aria-labelledby="diagnosis-findings">
                <h3 id="diagnosis-findings" className="text-sm font-medium">
                  Hallazgos
                </h3>
                <ul className="flex flex-col gap-1.5">
                  {proposal.suggestion.findings.map((finding, index) => (
                    // Positions are stable: the list comes from one answer and never reorders.
                    <li key={index} data-slot="finding" className="flex items-start gap-2 text-sm">
                      <StatusBadge tone={severityTones[finding.severity]}>
                        {severityLabels[finding.severity]}
                      </StatusBadge>
                      <span className="min-w-0 flex-1">{finding.description}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center gap-2 text-sm">
                  <Checkbox
                    id="diagnosis-include-findings"
                    checked={proposal.includeFindings}
                    disabled={isApplying}
                    onCheckedChange={(checked) => {
                      onIncludeFindingsChange(checked === true);
                    }}
                  />
                  <label htmlFor="diagnosis-include-findings">
                    Agregar hallazgos al diagnóstico
                  </label>
                </div>
              </section>
            ) : null}
            {canAddItems ? (
              <section className="flex flex-col gap-2" aria-labelledby="diagnosis-items">
                <h3 id="diagnosis-items" className="text-sm font-medium">
                  Ítems sugeridos
                </h3>
                {proposal.items.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Sin ítems sugeridos.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {proposal.items.map((item, index) => {
                      const id = `diagnosis-item-${String(index)}`;
                      return (
                        <li key={index} className="flex items-start gap-3 text-sm">
                          <Checkbox
                            id={id}
                            className="mt-0.5"
                            checked={proposal.selected.includes(index)}
                            disabled={isApplying}
                            onCheckedChange={(checked) => {
                              onToggleItem(index, checked === true);
                            }}
                          />
                          <label
                            htmlFor={id}
                            className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3"
                          >
                            <span className="min-w-0">
                              {item.quantity === 1
                                ? ''
                                : `${quantityFormat.format(item.quantity)} × `}
                              {item.description}
                              <span className="text-muted-foreground">
                                {item.kind === 'labor' ? ' · trabajo' : ' · repuesto'}
                              </span>
                              <span className="text-muted-foreground block text-xs">
                                {item.reason}
                              </span>
                            </span>
                            <span className="tabular-nums">
                              {formatMoney(item.unitPrice, currency)}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            ) : null}
          </div>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={isApplying} onClick={onCancel}>
            <XIcon />
            Cancelar
          </Button>
          <Button type="button" disabled={isApplying || isTooLong} onClick={onApply}>
            <CheckIcon />
            {isApplying ? 'Aplicando…' : 'Aplicar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
