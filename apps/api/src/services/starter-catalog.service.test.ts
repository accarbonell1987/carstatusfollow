import { beforeEach, describe, expect, it } from 'vitest';

import {
  STARTER_MAINTENANCE_RULES,
  STARTER_PART_NAMES,
  STARTER_REPAIR_TEMPLATES,
  STARTER_SERVICE_TYPES,
} from '../domain/default-catalog.js';
import { MaintenanceRuleInMemoryRepository } from '../repositories/maintenance-rules/index.js';
import { PartInMemoryRepository } from '../repositories/parts/index.js';
import { RepairTemplateInMemoryRepository } from '../repositories/repair-templates/index.js';
import { ServiceTypeInMemoryRepository } from '../repositories/service-types/index.js';
import { StarterCatalogInMemoryRepository } from '../repositories/starter-catalog/index.js';

import { StarterCatalogService } from './starter-catalog.service.js';

const SHOP = 'shop-1';
const EVERYTHING = { page: 1, pageSize: 10_000 };

describe('StarterCatalogService', () => {
  let serviceTypes: ServiceTypeInMemoryRepository;
  let parts: PartInMemoryRepository;
  let rules: MaintenanceRuleInMemoryRepository;
  let repairTemplates: RepairTemplateInMemoryRepository;
  let service: StarterCatalogService;

  beforeEach(() => {
    serviceTypes = new ServiceTypeInMemoryRepository();
    parts = new PartInMemoryRepository();
    rules = new MaintenanceRuleInMemoryRepository(async (shopId, id) => {
      const found = await serviceTypes.findById(shopId, id);
      return found ? { id: found.id, name: found.name } : null;
    });
    repairTemplates = new RepairTemplateInMemoryRepository();
    service = new StarterCatalogService(
      new StarterCatalogInMemoryRepository({ serviceTypes, parts, rules, repairTemplates })
    );
  });

  it('previews the whole catalog for an empty shop without writing anything', async () => {
    const summary = await service.preview(SHOP);

    expect(summary).toEqual({
      serviceTypes: { added: STARTER_SERVICE_TYPES.length, skipped: 0 },
      parts: { added: STARTER_PART_NAMES.length, skipped: 0 },
      rules: { added: STARTER_MAINTENANCE_RULES.length, skipped: 0 },
      repairTemplates: { added: STARTER_REPAIR_TEMPLATES.length, skipped: 0 },
    });
    expect((await serviceTypes.list(SHOP, EVERYTHING)).total).toBe(0);
    expect((await repairTemplates.list(SHOP, EVERYTHING)).total).toBe(0);
  });

  it('loads services and parts at price 0 and every plan switched off', async () => {
    await service.apply(SHOP);

    const loadedServices = (await serviceTypes.list(SHOP, EVERYTHING)).data;
    const loadedParts = (await parts.list(SHOP, EVERYTHING)).data;
    const loadedRules = await rules.list(SHOP);

    expect(loadedServices).toHaveLength(STARTER_SERVICE_TYPES.length);
    expect(loadedServices.every((serviceType) => serviceType.defaultLaborPrice === 0)).toBe(true);
    expect(loadedParts).toHaveLength(STARTER_PART_NAMES.length);
    expect(
      loadedParts.every((part) => part.unitPrice === 0 && part.sku === null && part.brand === null)
    ).toBe(true);
    expect(loadedRules).toHaveLength(STARTER_MAINTENANCE_RULES.length);
    expect(loadedRules.every((rule) => !rule.active)).toBe(true);
  });

  it('adds nothing when applied a second time', async () => {
    await service.apply(SHOP);
    const second = await service.apply(SHOP);

    expect(second).toEqual({
      serviceTypes: { added: 0, skipped: STARTER_SERVICE_TYPES.length },
      parts: { added: 0, skipped: STARTER_PART_NAMES.length },
      rules: { added: 0, skipped: STARTER_MAINTENANCE_RULES.length },
      repairTemplates: { added: 0, skipped: STARTER_REPAIR_TEMPLATES.length },
    });
    expect((await repairTemplates.list(SHOP, EVERYTHING)).total).toBe(
      STARTER_REPAIR_TEMPLATES.length
    );
    expect((await serviceTypes.list(SHOP, EVERYTHING)).total).toBe(STARTER_SERVICE_TYPES.length);
    expect((await parts.list(SHOP, EVERYTHING)).total).toBe(STARTER_PART_NAMES.length);
    expect(await rules.list(SHOP)).toHaveLength(STARTER_MAINTENANCE_RULES.length);
  });

  it('keeps what the shop already has, matching names ignoring case', async () => {
    const oil = await serviceTypes.create(SHOP, {
      name: 'CAMBIO DE ACEITE Y FILTRO',
      description: 'El nuestro',
      defaultLaborPrice: 150_000,
    });
    await parts.create(SHOP, {
      sku: 'FA-1',
      name: 'filtro de aceite',
      brand: 'Mann',
      unitPrice: 9,
    });
    // The shop already plans oil changes for cars, with its own interval.
    await rules.create(SHOP, {
      serviceTypeId: oil.id,
      vehicleType: 'car',
      vehicleId: null,
      everyDistance: 5_000,
      everyMonths: null,
      active: true,
    });

    const summary = await service.apply(SHOP);

    expect(summary.serviceTypes).toEqual({ added: STARTER_SERVICE_TYPES.length - 1, skipped: 1 });
    expect(summary.parts).toEqual({ added: STARTER_PART_NAMES.length - 1, skipped: 1 });
    expect(summary.rules).toEqual({ added: STARTER_MAINTENANCE_RULES.length - 1, skipped: 1 });
    expect(await serviceTypes.findById(SHOP, oil.id)).toMatchObject({
      name: 'CAMBIO DE ACEITE Y FILTRO',
      defaultLaborPrice: 150_000,
    });
    const oilRules = (await rules.list(SHOP)).filter((rule) => rule.serviceType.id === oil.id);
    // The shop's own car rule is untouched; the other vehicle types hang from its service.
    expect(oilRules.find((rule) => rule.vehicleType === 'car')).toMatchObject({
      everyDistance: 5_000,
      active: true,
    });
    expect(oilRules.map((rule) => rule.vehicleType).sort()).toEqual([
      'car',
      'motorcycle',
      'truck',
      'van',
    ]);
  });

  it('loads into one shop only', async () => {
    await service.apply(SHOP);

    expect((await serviceTypes.list('shop-2', EVERYTHING)).total).toBe(0);
    expect(await service.preview('shop-2')).toMatchObject({
      serviceTypes: { added: STARTER_SERVICE_TYPES.length, skipped: 0 },
    });
  });
});
