/**
 * Creates a shop ahead of its tenant, with the suggested starter catalog (prices at 0,
 * plans off). People sign in through the core-platform IAM: the first sign-in of the
 * tenant whose slug matches this shop's links them, and its users join from there. A
 * tenant without a seeded shop gets one created on its first sign-in instead.
 * Idempotent: running it again leaves an existing shop and its catalog alone.
 *
 *   pnpm --filter @app/api db:seed
 */
import 'dotenv/config';

import { z } from 'zod';

import { createPrismaClient } from '../lib/prisma.js';
import { StarterCatalogPrismaRepository } from '../repositories/starter-catalog/index.js';
import { StarterCatalogService } from '../services/starter-catalog.service.js';

const SeedSchema = z.object({
  CARSTATUS_DATABASE_URL: z.string().min(1),
  SEED_SHOP_NAME: z.string().min(1),
});

function toSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function seed(): Promise<void> {
  const settings = SeedSchema.parse(process.env);
  const prisma = createPrismaClient(settings.CARSTATUS_DATABASE_URL);
  const slug = toSlug(settings.SEED_SHOP_NAME);

  const isNewShop = (await prisma.shop.findUnique({ where: { slug } })) === null;
  const shop = await prisma.shop.upsert({
    where: { slug },
    update: {},
    create: { name: settings.SEED_SHOP_NAME, slug },
  });
  if (isNewShop) {
    // Only on creation: a shop that already exists may have deleted entries on purpose.
    const loaded = await new StarterCatalogService(
      new StarterCatalogPrismaRepository(prisma)
    ).apply(shop.id);
    console.log(
      `Starter catalog: ${String(loaded.serviceTypes.added)} services, ${String(loaded.parts.added)} parts, ${String(loaded.rules.added)} plans (off).`
    );
  }
  await prisma.$disconnect();

  console.log(
    `Shop "${shop.name}" (${shop.slug}) is ready; it links to the IAM tenant with that slug.`
  );
}

await seed();
