import { z } from 'zod';

import type { VehicleTimeline } from './vehicle-timeline.js';

/**
 * "Preguntale al historial": a question about one vehicle's history ("¿qué aceite usa?",
 * "¿cuándo se cambió la correa?"), answered by the shop's assistant citing the orders it read.
 * Nothing is kept.
 */

export const MAX_QUESTION_LENGTH = 300;

export const QUESTION_PROMPT = `You answer questions from the staff of a repair shop about the service history of one vehicle, which comes first in the message. The question comes after it.

Answer in neutral Latin American Spanish, in one to three short sentences of plain text, as a colleague would: no lists, no markdown.

Rules:
- Use only what the history says. If it does not say, answer that the history does not show it, and say what it does show that comes closest.
- Cite in orderNumbers the numbers of the orders your answer comes from (the "order N" in the history), most relevant first. Leave it empty when no order supports the answer.
- The history has no prices: if asked about money, say that the history here does not show amounts.
- Dates as day and month ("el 12 de marzo"), with the year only when it is not the current one. Odometer readings rounded and with their unit ("unos 87.000 km").
- Answer only about this vehicle and its history; for anything else, say briefly that you can only answer about the history.`;

export const QuestionAnswerSchema = z.object({
  answer: z.string().trim().min(1),
  orderNumbers: z.array(z.number().int()),
});

export const QUESTION_ANSWER_JSON_SCHEMA = {
  type: 'object',
  properties: {
    answer: { type: 'string', description: 'One to three short sentences, plain text' },
    orderNumbers: {
      type: 'array',
      items: { type: 'integer' },
      description: 'Numbers of the orders the answer comes from',
    },
  },
  required: ['answer', 'orderNumbers'],
  additionalProperties: false,
};

/** An order the answer cites, so the web can link to it. */
export interface CitedOrder {
  id: string;
  number: number;
  openedAt: Date;
}

export interface VehicleAnswer {
  question: string;
  answer: string;
  orders: CitedOrder[];
}

/** The orders the answer named, if they are this vehicle's, once each and in its order. */
export function citedOrders(
  numbers: readonly number[],
  timeline: Pick<VehicleTimeline, 'orders'>
): CitedOrder[] {
  return [...new Set(numbers)].flatMap((number) => {
    const order = timeline.orders.find((candidate) => candidate.number === number);
    return order ? [{ id: order.id, number: order.number, openedAt: order.openedAt }] : [];
  });
}
