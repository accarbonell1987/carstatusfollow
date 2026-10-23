'use client';

import { useEffect, useRef, useState } from 'react';

import { reconcileDetailsForm, type OrderDetailsFormData } from '../order-details';
import { formatDecimalInput, parseOdometer, type ServiceOrder } from '../service-orders.types';

import { parseMoneyInput } from '@/shared';
import type { ServiceOrderUpdate } from '@/types/entities';

export type { OrderDetailsFormData };

function toFormData(order: ServiceOrder): OrderDetailsFormData {
  return {
    odometerIn: order.odometerIn === null ? '' : String(order.odometerIn),
    complaint: order.complaint ?? '',
    diagnosis: order.diagnosis ?? '',
    notes: order.notes ?? '',
    tax: order.tax === 0 ? '' : formatDecimalInput(order.tax),
  };
}

/**
 * The editable header of an order. A new version of the order refreshes every field the
 * person has not touched, so a save coming back never erases what they typed meanwhile.
 * Only what changed is sent, and notes and tax save apart: notes can change on a finished
 * order, tax cannot.
 */
export function useOrderDetailsForm(order: ServiceOrder | null) {
  const [form, setForm] = useState<OrderDetailsFormData | null>(null);

  const baseline = useRef<OrderDetailsFormData | null>(null);

  useEffect(() => {
    const incoming = order ? toFormData(order) : null;
    const previous = baseline.current;
    baseline.current = incoming;
    setForm((current) => (incoming ? reconcileDetailsForm(current, previous, incoming) : null));
  }, [order]);

  const original = order ? toFormData(order) : null;
  const changedKeys =
    form && original
      ? (Object.keys(form) as (keyof OrderDetailsFormData)[]).filter(
          (key) => form[key] !== original[key]
        )
      : [];
  const odometer = form ? parseOdometer(form.odometerIn) : null;
  const tax = form ? parseMoneyInput(form.tax) : 0;

  const toChanges = (part: 'details' | 'tax'): ServiceOrderUpdate => {
    if (!form) {
      return {};
    }
    const changes: ServiceOrderUpdate = {};
    const keys = changedKeys.filter((key) => (part === 'tax') === (key === 'tax'));
    for (const key of keys) {
      if (key === 'odometerIn') {
        changes.odometerIn = odometer ?? null;
      } else if (key === 'tax') {
        changes.tax = tax ?? 0;
      } else {
        changes[key] = form[key] || null;
      }
    }
    return changes;
  };

  return {
    form,
    setForm,
    isDetailsDirty: changedKeys.some((key) => key !== 'tax'),
    isTaxDirty: changedKeys.includes('tax'),
    isOdometerValid: odometer !== undefined,
    isTaxValid: tax !== null,
    toChanges,
  };
}
