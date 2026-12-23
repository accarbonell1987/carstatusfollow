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
  FieldGroup,
  FieldLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@core/ui';
import { ArrowRightIcon, CheckIcon, EyeIcon, PercentIcon, XIcon } from 'lucide-react';

import { describePriceChange, type PriceChangeForm, type PriceDirection } from '../price-change';

import { formatMoney } from '@/shared';
import { NumberInput, SegmentedControl, type SegmentedOption } from '@/shared/components';
import type { PartPriceChangePreview } from '@/types/entities';

const directionOptions: SegmentedOption<PriceDirection>[] = [
  { value: 'raise', label: 'Subir' },
  { value: 'lower', label: 'Bajar' },
];

// Brands go prefixed: one could be called "all", and Select takes no empty value.
const ALL_PARTS = 'all';
const BRAND_PREFIX = 'brand:';

interface PriceChangeButtonProps {
  currency: string;
  isOpen: boolean;
  form: PriceChangeForm;
  brands: string[];
  preview: PartPriceChangePreview | null;
  errorMessage: string | null;
  isPreviewing: boolean;
  isApplying: boolean;
  onOpen: () => void;
  onClose: () => void;
  onFormChange: (form: PriceChangeForm) => void;
  onPreview: () => void;
  onApply: () => void;
}

/**
 * "Cambiar precios" and its dialog. "Aplicar" stays off until the preview says how many prices
 * change; touching the form drops the preview.
 */
export function PriceChangeButton({
  currency,
  isOpen,
  form,
  brands,
  preview,
  errorMessage,
  isPreviewing,
  isApplying,
  onOpen,
  onClose,
  onFormChange,
  onPreview,
  onApply,
}: PriceChangeButtonProps) {
  const isBusy = isPreviewing || isApplying;

  return (
    <>
      <Button variant="outline" onClick={onOpen}>
        <PercentIcon />
        Cambiar precios
      </Button>
      <Dialog
        open={isOpen}
        onOpenChange={(isOpenNow) => {
          if (!isOpenNow) {
            onClose();
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Cambiar precios por porcentaje</DialogTitle>
            <DialogDescription>
              Cambia el precio de referencia de los repuestos. Las órdenes ya cargadas guardan el
              suyo.
            </DialogDescription>
          </DialogHeader>
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              onPreview();
            }}
          >
            <fieldset disabled={isBusy}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="price-change-percent" required>
                    Porcentaje
                  </FieldLabel>
                  <div className="flex gap-2">
                    <SegmentedControl
                      label="Subir o bajar"
                      value={form.direction}
                      options={directionOptions}
                      onChange={(direction) => {
                        onFormChange({ ...form, direction });
                      }}
                    />
                    <NumberInput
                      id="price-change-percent"
                      className="flex-1"
                      value={form.percent}
                      onChange={(percent) => {
                        onFormChange({ ...form, percent });
                      }}
                      maxDecimals={2}
                      suffix="%"
                      placeholder="10"
                      autoFocus
                    />
                  </div>
                </Field>
                <Field>
                  <FieldLabel htmlFor="price-change-brand">Repuestos</FieldLabel>
                  <Select
                    value={form.brand === null ? ALL_PARTS : `${BRAND_PREFIX}${form.brand}`}
                    onValueChange={(value) => {
                      onFormChange({
                        ...form,
                        brand: value === ALL_PARTS ? null : value.slice(BRAND_PREFIX.length),
                      });
                    }}
                    disabled={isBusy}
                  >
                    <SelectTrigger id="price-change-brand">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL_PARTS}>Todos los repuestos</SelectItem>
                      {brands.map((brand) => (
                        <SelectItem key={brand} value={`${BRAND_PREFIX}${brand}`}>
                          Solo {brand}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Button type="submit" variant="outline">
                  <EyeIcon />
                  {isPreviewing ? 'Calculando…' : 'Ver cambios'}
                </Button>
              </FieldGroup>
            </fieldset>
          </form>
          {errorMessage ? (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : null}
          <div aria-live="polite">
            {preview ? <PriceChangeSummary preview={preview} currency={currency} /> : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={isApplying}>
              <XIcon />
              Cancelar
            </Button>
            <Button onClick={onApply} disabled={!preview || preview.changed === 0 || isBusy}>
              <CheckIcon />
              {isApplying ? 'Aplicando…' : 'Aplicar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PriceChangeSummary({
  preview,
  currency,
}: {
  preview: PartPriceChangePreview;
  currency: string;
}) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="font-medium">{describePriceChange(preview)}</p>
      {preview.examples.length > 0 ? (
        <ul className="divide-y rounded-lg border">
          {preview.examples.map((example) => (
            <li
              key={example.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2"
            >
              <span className="min-w-0 break-words">
                {example.name}
                {example.brand ? (
                  <span className="text-muted-foreground"> · {example.brand}</span>
                ) : null}
              </span>
              <span className="ml-auto flex items-center gap-2 tabular-nums">
                <span className="text-muted-foreground">
                  <span className="sr-only">Antes </span>
                  {formatMoney(example.before, currency)}
                </span>
                <ArrowRightIcon className="text-muted-foreground size-3.5" aria-hidden />
                <span className="font-medium">
                  <span className="sr-only">Después </span>
                  {formatMoney(example.after, currency)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {preview.changed > preview.examples.length ? (
        <p className="text-muted-foreground">
          Son ejemplos: los demás cambian con el mismo porcentaje.
        </p>
      ) : null}
    </div>
  );
}
