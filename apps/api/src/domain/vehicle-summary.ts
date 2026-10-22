import { createHash } from 'node:crypto';

import { z } from 'zod';

import type { VehicleTimeline } from './vehicle-timeline.js';
import type { Vehicle } from './vehicle.js';

/**
 * "Lo que hay que saber de este auto": a short summary of a vehicle's history, written by the
 * shop's assistant and kept until the history changes.
 */

export interface VehicleSummary {
  id: string;
  vehicleId: string;
  text: string;
  /** Things worth a look: "tercer cambio de batería en 2 años". */
  alerts: string[];
  /** False once the history changed after it was written. */
  isCurrent: boolean;
  /** Whether it was already read aloud by the shop's provider. */
  hasAudio: boolean;
  createdAt: Date;
}

/** What the summary is built from, without the parts that change on their own. */
export const SUMMARY_PROMPT = `You summarize a vehicle's service history for the staff of the repair shop that keeps it. They read it on their phone or listen to it before talking to the customer.

Write in neutral Latin American Spanish, as a colleague would tell it: plain words, no lists, no markdown.

The summary (summary) is 3 to 5 short sentences, in this order when there is something to say:
- the general state of the vehicle and how often it comes;
- the last visit: when, at what odometer, what was done;
- what comes next: maintenance due or overdue, an open repair;
- what repeats: the same part or complaint again and again.

Alerts (alerts) are at most 4 short sentences, only for what deserves attention: a part replaced too often ("tercer cambio de batería en dos años"), a complaint that keeps coming back, overdue maintenance, a repair on hold. Leave the list empty when nothing stands out.

Rules:
- Use only what the history says. Do not guess causes, do not recommend work the history does not support, do not invent dates or numbers.
- Never mention prices or money.
- Dates as day and month ("el 12 de marzo"), with the year only when it is not the current one. Odometer readings rounded and with their unit ("unos 87.000 km").
- If the history is very short, say so in one sentence and stop.`;

export const SummaryAnswerSchema = z.object({
  summary: z.string().trim().min(1),
  alerts: z.array(z.string()),
});

export const SUMMARY_ANSWER_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: '3 to 5 short sentences, plain text' },
    alerts: {
      type: 'array',
      items: { type: 'string' },
      description: 'At most 4; empty when nothing stands out',
    },
  },
  required: ['summary', 'alerts'],
  additionalProperties: false,
};

const MAX_ALERTS = 4;
const MAX_ORDERS = 20;

const dayOf = (date: Date) => date.toISOString().slice(0, 10);

/** Claude's answer, tidied: no blank alerts, no more than four. */
export function cleanSummaryAnswer(answer: z.infer<typeof SummaryAnswerSchema>) {
  return {
    text: answer.summary.trim(),
    alerts: answer.alerts
      .map((alert) => alert.trim())
      .filter(Boolean)
      .slice(0, MAX_ALERTS),
  };
}

/**
 * The history as Claude reads it: the vehicle, the visits newest first with what was done,
 * repairs and the maintenance coming up. No prices: the summary never talks money.
 */
export function renderHistoryForSummary(
  vehicle: Vehicle,
  timeline: VehicleTimeline,
  today: Date
): string {
  const year = vehicle.year === null ? '' : ` ${String(vehicle.year)}`;
  const orders = timeline.orders.slice(0, MAX_ORDERS).map((order) => {
    const odometer =
      order.odometerIn === null ? '' : `, ${String(order.odometerIn)} ${vehicle.usageUnit}`;
    const items =
      order.items.map((item) => `${item.description} x${String(item.quantity)}`).join('; ') ||
      'no items';
    const details = [
      order.complaint ? `asked: ${order.complaint}` : null,
      order.diagnosis ? `diagnosis: ${order.diagnosis}` : null,
      order.intake?.warningLights.length
        ? `warning lights on: ${order.intake.warningLights.join(', ')}`
        : null,
    ].filter(Boolean);
    return `- ${dayOf(order.openedAt)}${odometer}, order ${String(order.number)} (${order.status}): ${items}${details.length ? ` — ${details.join('; ')}` : ''}`;
  });
  const repairs = (timeline.repairs ?? []).map(
    (repair) =>
      `- ${repair.title} (${repair.status}), started ${dayOf(repair.startedAt)}: ${repair.stages.map((stage) => `${stage.title} [${stage.state}]`).join(' → ')}${repair.holdReason ? ` — on hold: ${repair.holdReason}` : ''}`
  );
  const upcoming = (timeline.upcoming ?? []).map((due) => {
    const when = [
      due.dueOdometer === null ? null : `at ${String(due.dueOdometer)} ${vehicle.usageUnit}`,
      due.dueDate === null ? null : `by ${due.dueDate}`,
    ]
      .filter(Boolean)
      .join(' or ');
    return `- ${due.serviceType.name} ${when} (${due.status})`;
  });
  const supplies = timeline.supplies
    .slice(0, 10)
    .map(
      (supply) =>
        `- ${supply.description}: ${String(supply.quantity)} in ${String(supply.orderCount)} orders, last ${dayOf(supply.lastUsedAt)}`
    );
  return [
    `Today: ${dayOf(today)}.`,
    `Vehicle: ${vehicle.make} ${vehicle.model}${year}, plate ${vehicle.plate ?? 'none'}, current odometer ${String(vehicle.currentOdometer)} ${vehicle.usageUnit}.`,
    `Completed visits: ${String(timeline.totals.visitCount)}.`,
    orders.length ? `Visits, newest first:\n${orders.join('\n')}` : 'No visits.',
    repairs.length ? `Long repairs:\n${repairs.join('\n')}` : null,
    upcoming.length ? `Maintenance coming up:\n${upcoming.join('\n')}` : null,
    supplies.length ? `Parts used most:\n${supplies.join('\n')}` : null,
  ]
    .filter(Boolean)
    .join('\n\n');
}

/**
 * Identifies the history a summary read. The first line ("Today") is left out, so a summary
 * stays current from one day to the next while nothing else changes.
 */
export function historyFingerprint(rendered: string): string {
  const history = rendered.split('\n\n').slice(1).join('\n\n');
  return createHash('sha256').update(history).digest('hex');
}
