/**
 * Fills the vehicle catalog the form suggests makes and models from. Idempotent and only
 * additive: it never deletes or renames, so running it again is always safe.
 *
 *   pnpm --filter @app/api db:catalog:vehicles           # the curated Paraguayan list
 *   pnpm --filter @app/api db:catalog:vehicles --nhtsa   # plus models from NHTSA vPIC
 *
 * The API already adds the curated list on every start; this script is for a database the
 * API has not started against yet, and for the optional vPIC pass. vPIC is the US market:
 * it only adds models to the makes the curated list names, never new makes, and a make it
 * does not know or a failed request is skipped. The API never calls vPIC at runtime.
 */
import 'dotenv/config';

import { z } from 'zod';

import { CURATED_VEHICLE_CATALOG } from '../domain/vehicle-catalog.data.js';
import { entryVehicleTypes, type VehicleCatalogEntry } from '../domain/vehicle-catalog.js';
import type { VehicleType } from '../domain/vehicle.js';
import { createPrismaClient } from '../lib/prisma.js';
import { VehicleCatalogPrismaRepository } from '../repositories/vehicle-catalog/index.js';
import { VehiclePrismaRepository } from '../repositories/vehicles/index.js';
import { VehicleCatalogService } from '../services/vehicle-catalog.service.js';

const VPIC_URL = 'https://vpic.nhtsa.dot.gov/api/vehicles';

/**
 * vPIC's vehicle types for ours. SUVs and pickups are "multipurpose passenger vehicle" or
 * "truck" there, but our trucks are heavy ones: mixing vPIC's light trucks into them would
 * suggest a Ford F-150 for a Scania form, so only cars, MPVs and motorcycles are asked.
 */
const VPIC_TYPES: Partial<Record<VehicleType, readonly string[]>> = {
  car: ['car', 'multipurpose passenger vehicle (mpv)'],
  motorcycle: ['motorcycle'],
};

const VpicModelsSchema = z.object({
  Results: z.array(z.object({ Model_Name: z.string() })),
});

async function fetchVpicModels(make: string, vpicType: string): Promise<string[]> {
  const url = `${VPIC_URL}/GetModelsForMakeYear/make/${encodeURIComponent(make)}/vehicletype/${encodeURIComponent(vpicType)}?format=json`;
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) {
    throw new Error(`HTTP ${String(response.status)}`);
  }
  const { Results } = VpicModelsSchema.parse(await response.json());
  return Results.map((result) => result.Model_Name);
}

/** One request per make and type, one at a time: vPIC throttles bursts without saying how. */
async function collectVpicEntries(): Promise<VehicleCatalogEntry[]> {
  const entries: VehicleCatalogEntry[] = [];
  for (const curated of CURATED_VEHICLE_CATALOG) {
    for (const vehicleType of entryVehicleTypes(curated)) {
      for (const vpicType of VPIC_TYPES[vehicleType] ?? []) {
        try {
          const models = await fetchVpicModels(curated.make, vpicType);
          if (models.length > 0) {
            entries.push({ make: curated.make, models: { [vehicleType]: models } });
          }
        } catch (error) {
          console.warn(`vPIC: skipped ${curated.make} (${vpicType}):`, error);
        }
      }
    }
  }
  return entries;
}

async function importVehicleCatalog(): Promise<void> {
  const { CARSTATUS_DATABASE_URL } = z
    .object({ CARSTATUS_DATABASE_URL: z.string().min(1) })
    .parse(process.env);
  const prisma = createPrismaClient(CARSTATUS_DATABASE_URL);
  const service = new VehicleCatalogService(
    new VehicleCatalogPrismaRepository(prisma),
    new VehiclePrismaRepository(prisma)
  );

  const curated = await service.importCurated();
  console.log(
    `Curated list: added ${String(curated.makesAdded)} makes, ${String(curated.modelsAdded)} models.`
  );

  if (process.argv.includes('--nhtsa')) {
    const fromVpic = await service.importEntries(await collectVpicEntries());
    console.log(`NHTSA vPIC: added ${String(fromVpic.modelsAdded)} models.`);
  }
  await prisma.$disconnect();
}

await importVehicleCatalog();
