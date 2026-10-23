export interface OrderDetailsFormData {
  odometerIn: string;
  complaint: string;
  diagnosis: string;
  notes: string;
  tax: string;
}

/**
 * The form after a new version of the order arrives. A field the person has not touched since
 * the last version takes the new value; one they changed keeps what they typed, so a save
 * that comes back while they are still writing does not erase the next words.
 */
export function reconcileDetailsForm(
  current: OrderDetailsFormData | null,
  baseline: OrderDetailsFormData | null,
  incoming: OrderDetailsFormData
): OrderDetailsFormData {
  if (!current || !baseline) {
    return incoming;
  }
  const merged = { ...incoming };
  for (const key of Object.keys(incoming) as (keyof OrderDetailsFormData)[]) {
    if (current[key] !== baseline[key]) {
      merged[key] = current[key];
    }
  }
  return merged;
}
