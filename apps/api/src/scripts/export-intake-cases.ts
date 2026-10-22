/**
 * Writes a shop's confirmed receptions as anonymized evaluation cases, one JSON per line, for
 * `eval:intake` to run against a new prompt or model before it ships.
 *
 *   pnpm --filter @app/api eval:export --shop <shopId> [--limit 100] [--out intake-cases.jsonl]
 *
 * Each case keeps what the front desk wrote or dictated and what the person opened the order
 * with, with the plate, the customer's name, phones and emails taken out, plus the shop's
 * services, parts and instructions. Photos are not kept with the drafts, so cases are text
 * only. The file still holds the shop's work: keep it out of the repository.
 */
import 'dotenv/config';

import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

import { z } from 'zod';

import { anonymizeReception, anonymizeText, type EvalCase } from '../domain/intake-eval.js';
import type { ConfirmedReception } from '../domain/intake-learning.js';
import { combineDictation } from '../domain/transcription.js';
import { Prisma } from '../generated/prisma/client.js';
import { createPrismaClient } from '../lib/prisma.js';
import { IntakeDraftPrismaRepository } from '../repositories/intake-drafts/index.js';
import { ServiceOrderIntakePrismaRepository } from '../repositories/service-order-intakes/index.js';
import { ServiceOrderPrismaRepository } from '../repositories/service-orders/index.js';
import { IntakeLearningService } from '../services/intake-learning.service.js';

const MAX_PARTS = 500;
const MAX_SERVICES = 300;

const EnvSchema = z.object({ CARSTATUS_DATABASE_URL: z.string().min(1) });

async function exportCases(): Promise<void> {
  const { values } = parseArgs({
    options: {
      shop: { type: 'string' },
      limit: { type: 'string', default: '100' },
      out: { type: 'string', default: 'intake-cases.jsonl' },
    },
  });
  if (!values.shop) {
    throw new Error('Pass the shop: --shop <shopId>');
  }
  const shopId = values.shop;
  const limit = Number(values.limit);
  const prisma = createPrismaClient(EnvSchema.parse(process.env).CARSTATUS_DATABASE_URL);

  try {
    // Receptions that ended since anyone last looked are compared first.
    const drafts = new IntakeDraftPrismaRepository(prisma);
    await new IntakeLearningService(drafts, {
      orders: new ServiceOrderPrismaRepository(prisma),
      intakes: new ServiceOrderIntakePrismaRepository(prisma),
    }).settle(shopId);

    const [shop, settings, services, parts, rows] = await Promise.all([
      prisma.shop.findUniqueOrThrow({ where: { id: shopId }, select: { currency: true } }),
      prisma.shopAiSettings.findUnique({
        where: { shopId },
        select: { instructions: true, vocabulary: true },
      }),
      prisma.serviceType.findMany({
        where: { shopId },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
        take: MAX_SERVICES,
      }),
      prisma.part.findMany({
        where: { shopId },
        select: { id: true, name: true, brand: true, sku: true },
        orderBy: { name: 'asc' },
        take: MAX_PARTS,
      }),
      prisma.intakeDraft.findMany({
        where: { shopId, confirmed: { not: Prisma.DbNull } },
        orderBy: { usedAt: 'desc' },
        take: limit,
        select: {
          text: true,
          transcript: true,
          confirmed: true,
          serviceOrder: {
            select: {
              vehicle: {
                select: {
                  make: true,
                  model: true,
                  year: true,
                  type: true,
                  plate: true,
                  usageUnit: true,
                  customer: { select: { name: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    const cases = rows.flatMap((row, index): EvalCase[] => {
      const vehicle = row.serviceOrder?.vehicle;
      if (!vehicle || !row.confirmed) {
        return [];
      }
      const identity = { plate: vehicle.plate, customerName: vehicle.customer.name };
      return [
        {
          id: `c${String(index + 1)}`,
          said: anonymizeText(combineDictation(row.transcript, row.text), identity) ?? '',
          vehicle: {
            make: vehicle.make,
            model: vehicle.model,
            year: vehicle.year,
            type: vehicle.type,
            usageUnit: vehicle.usageUnit,
          },
          shop: {
            currency: shop.currency,
            instructions: settings?.instructions ?? null,
            vocabulary: settings?.vocabulary ?? null,
            services,
            parts,
          },
          expected: anonymizeReception(row.confirmed as unknown as ConfirmedReception, identity),
        },
      ];
    });

    await writeFile(values.out, cases.map((each) => JSON.stringify(each)).join('\n') + '\n');
    console.log(`${String(cases.length)} cases written to ${values.out}`);
  } finally {
    await prisma.$disconnect();
  }
}

exportCases().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
