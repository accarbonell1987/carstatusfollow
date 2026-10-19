/**
 * Creates a shop ahead of its tenant, with the suggested starter catalog (prices at 0,
 * plans off), and links it to a core-platform tenant when SEED_TENANT_ID is given (the
 * tenant uuid from the IAM backoffice). Linking is only ever done here, by someone who
 * knows which tenant owns the shop: never by matching slugs at sign-in. A tenant without
 * a seeded shop gets one created on its first sign-in instead.
 * Idempotent: running it again leaves the catalog alone; it only (re)sets the tenant link.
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
  SEED_TENANT_ID: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().uuid().optional()
  ),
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
    update: settings.SEED_TENANT_ID ? { tenantId: settings.SEED_TENANT_ID } : {},
    create: { name: settings.SEED_SHOP_NAME, slug, tenantId: settings.SEED_TENANT_ID ?? null },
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
    shop.tenantId
      ? `Shop "${shop.name}" (${shop.slug}) is ready for tenant ${shop.tenantId}.`
      : `Shop "${shop.name}" (${shop.slug}) is ready; set SEED_TENANT_ID to link it to its tenant.`
  );
}

await seed();
