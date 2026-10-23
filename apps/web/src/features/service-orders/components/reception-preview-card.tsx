'use client';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  cn,
  Label,
  Spinner,
  Switch,
} from '@core/ui';
import { ClipboardListIcon, ListOrderedIcon, PlusIcon, SparklesIcon, XIcon } from 'lucide-react';
import Link from 'next/link';

import type { ReceptionKind } from '../reception';
import type { OrderDraft } from '../service-orders.types';

import { routes } from '@/shared';
import { FormActions, ProposalItems } from '@/shared/components';

interface ReceptionPreviewCardProps {
  kind: ReceptionKind;
  suggestedKind: ReceptionKind;
  /** Whether the plan has repairs by stages; without them, it is always an order. */
  canOpenRepairs: boolean;
  /** Why it opens what it opens, under the switch. */
  kindDescription: string;
  draft: OrderDraft | null;
  currency: string;
  estimate: string;
  notifyCustomer: boolean;
  /** Without an email or consent the switch has no one to write to. */
  canNotify: boolean;
  isSaving: boolean;
  canSubmit: boolean;
  onKindChange: (kind: ReceptionKind) => void;
  onDraftChange: (draft: OrderDraft) => void;
  onNotifyChange: (notify: boolean) => void;
  onSubmit: () => void;
}

const kindOptions: { value: ReceptionKind; label: string; Icon: typeof ClipboardListIcon }[] = [
  { value: 'order', label: 'Orden', Icon: ClipboardListIcon },
  { value: 'repair', label: 'Reparación', Icon: ListOrderedIcon },
];

/**
 * What opens: an order or a repair by stages (the assistant proposes, the person confirms
 * with one tap), the jobs and parts it adds with their estimate, and whether the customer
 * hears about each change.
 */
export function ReceptionPreviewCard({
  kind,
  suggestedKind,
  canOpenRepairs,
  kindDescription,
  draft,
  currency,
  estimate,
  notifyCustomer,
  canNotify,
  isSaving,
  canSubmit,
  onKindChange,
  onDraftChange,
  onNotifyChange,
  onSubmit,
}: ReceptionPreviewCardProps) {
  const hasItems = draft !== null && draft.proposal.items.length > 0;

  return (
    <Card className="border-primary/35">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Vista previa
        </CardTitle>
        {draft && canOpenRepairs ? (
          <span className="text-primary flex items-center gap-1 text-xs font-semibold">
            <SparklesIcon className="size-3" />
            La IA sugiere: {suggestedKind === 'order' ? 'Orden' : 'Reparación'}
          </span>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {canOpenRepairs ? (
          <>
            <div
              role="radiogroup"
              aria-label="Qué se abre"
              className="bg-muted grid grid-cols-2 gap-1 rounded-md p-1"
            >
              {kindOptions.map(({ value, label, Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={kind === value}
                  disabled={isSaving}
                  onClick={() => {
                    onKindChange(value);
                  }}
                  className={cn(
                    'focus-visible:ring-ring flex min-h-9 items-center justify-center gap-1.5 rounded-sm border text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none',
                    kind === value
                      ? 'bg-background text-foreground font-semibold shadow-sm'
                      : 'text-muted-foreground border-transparent font-medium'
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              ))}
            </div>
            <p className="text-muted-foreground text-xs">{kindDescription}</p>
          </>
        ) : null}
        {hasItems ? (
          <>
            <ProposalItems
              items={draft.proposal.items}
              currency={currency}
              selected={draft.selectedItems}
              isDisabled={isSaving}
              onToggle={(index, isSelected) => {
                onDraftChange({
                  ...draft,
                  selectedItems: isSelected
                    ? [...draft.selectedItems, index].sort((a, b) => a - b)
                    : draft.selectedItems.filter((each) => each !== index),
                });
              }}
            />
            <div className="flex items-baseline justify-between gap-2 border-t pt-3">
              <span className="text-muted-foreground text-xs">Estimado · precios del catálogo</span>
              <span className="text-lg font-bold">{estimate}</span>
            </div>
          </>
        ) : (
          <p className="text-muted-foreground text-sm">
            Los trabajos y repuestos que proponga la IA aparecen acá. También los sumás después en
            la orden.
          </p>
        )}
        <div className="flex items-center gap-3">
          <Switch
            id="reception-notify"
            checked={notifyCustomer && canNotify}
            disabled={!canNotify || isSaving}
            onCheckedChange={onNotifyChange}
          />
          <Label htmlFor="reception-notify" className="text-sm font-normal">
            {canNotify
              ? 'Avisar al cliente por mail cuando cambie de estado'
              : 'El cliente no tiene mail o no quiere avisos'}
          </Label>
        </div>
        <FormActions>
          <Button variant="outline" disabled={isSaving} asChild>
            <Link href={routes.serviceOrders}>
              <XIcon />
              Cancelar
            </Link>
          </Button>
          <Button disabled={!canSubmit} onClick={onSubmit}>
            {isSaving ? <Spinner /> : <PlusIcon />}
            {isSaving ? 'Abriendo…' : kind === 'repair' ? 'Generar reparación' : 'Generar orden'}
          </Button>
        </FormActions>
      </CardContent>
    </Card>
  );
}
