/**
 * Creates the first shop and its owner so the MVP can be used before there is a sign-up
 * flow. A new shop also gets the suggested starter catalog (prices at 0, plans off).
 * Idempotent: running it again updates the owner's name and password and leaves the
 * catalog alone.
 *
 *   pnpm --filter @app/api db:seed
 */
import 'dotenv/config';

import { z } from 'zod';

import { hashPassword } from '../lib/password.js';
import { createPrismaClient } from '../lib/prisma.js';
import { StarterCatalogPrismaRepository } from '../repositories/starter-catalog/index.js';
import { StarterCatalogService } from '../services/starter-catalog.service.js';

const SeedSchema = z.object({
  CARSTATUS_DATABASE_URL: z.string().min(1),
  SEED_SHOP_NAME: z.string().min(1),
  SEED_OWNER_EMAIL: z.string().email(),
  SEED_OWNER_NAME: z.string().min(1),
  SEED_OWNER_PASSWORD: z.string().min(8),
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
  const email = settings.SEED_OWNER_EMAIL.toLowerCase();
  const passwordHash = await hashPassword(settings.SEED_OWNER_PASSWORD);

  const isNewShop = (await prisma.shop.findUnique({ where: { slug } })) === null;
  const shop = await prisma.shop.upsert({
    where: { slug },
    update: {},
    create: { name: settings.SEED_SHOP_NAME, slug },
  });
  const user = await prisma.user.upsert({
    where: { email },
    update: { name: settings.SEED_OWNER_NAME, passwordHash },
    create: { email, name: settings.SEED_OWNER_NAME, passwordHash },
  });
  await prisma.membership.upsert({
    where: { userId_shopId: { userId: user.id, shopId: shop.id } },
    update: { role: 'owner' },
    create: { userId: user.id, shopId: shop.id, role: 'owner' },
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

  console.log(`Shop "${shop.name}" (${shop.slug}) with owner ${user.email} is ready.`);
}

await seed();
