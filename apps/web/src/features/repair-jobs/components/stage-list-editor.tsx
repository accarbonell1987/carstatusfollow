'use client';

import { Button, Input } from '@core/ui';
import { PlusIcon, Trash2Icon } from 'lucide-react';

import { EMPTY_STAGE_FORM, type StageFormData } from '../repair-jobs.types';

import { MoneyInput } from '@/shared/components';

interface StageListEditorProps {
  stages: StageFormData[];
  onChange: (stages: StageFormData[]) => void;
  /** The shop's currency: the amount fields' decimals and symbol. */
  currency: string;
}

/**
 * The stages of a new repair or a template, one row each: title and estimated amount. A note
 * or "afuera del taller" that came from a template rides along and shows as a hint.
 */
export function StageListEditor({ stages, onChange, currency }: StageListEditorProps) {
  const setStage = (index: number, stage: StageFormData) => {
    onChange(stages.map((current, position) => (position === index ? stage : current)));
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Etapas</legend>
      {stages.map((stage, index) => (
        <div key={index} className="grid grid-cols-[1.5rem_1fr_9rem_auto] items-center gap-2">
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
          <MoneyInput
            aria-label={`Monto estimado de la etapa ${String(index + 1)}`}
            currency={currency}
            value={stage.estimatedAmount}
            placeholder="Monto est."
            onChange={(value) => {
              setStage(index, { ...stage, estimatedAmount: value });
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Quitar la etapa ${String(index + 1)}`}
            disabled={stages.length === 1}
            onClick={() => {
              onChange(stages.filter((_, position) => position !== index));
            }}
          >
            <Trash2Icon />
          </Button>
          {stage.isExternal || stage.customerNote ? (
            <p className="text-muted-foreground col-start-2 col-end-4 -mt-1 truncate text-xs">
              {[stage.isExternal ? 'Afuera del taller' : null, stage.customerNote || null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          ) : null}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => {
          onChange([...stages, EMPTY_STAGE_FORM]);
        }}
      >
        <PlusIcon />
        Agregar etapa
      </Button>
    </fieldset>
  );
}
