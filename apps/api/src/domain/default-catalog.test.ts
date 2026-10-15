import { describe, expect, it } from 'vitest';

import {
  STARTER_MAINTENANCE_RULES,
  STARTER_PART_NAMES,
  STARTER_SERVICE_TYPES,
} from './default-catalog.js';

const lower = (name: string) => name.toLowerCase();

describe('starter catalog data', () => {
  it('has no repeated service or part names', () => {
    const serviceNames = STARTER_SERVICE_TYPES.map((serviceType) => lower(serviceType.name));

    expect(new Set(serviceNames).size).toBe(serviceNames.length);
    expect(new Set(STARTER_PART_NAMES.map(lower)).size).toBe(STARTER_PART_NAMES.length);
  });

  it('plans only services of the catalog, each with an interval', () => {
    const serviceNames = new Set(STARTER_SERVICE_TYPES.map((serviceType) => serviceType.name));

    STARTER_MAINTENANCE_RULES.forEach((rule) => {
      expect(serviceNames).toContain(rule.serviceTypeName);
      expect(rule.everyDistance ?? rule.everyMonths).not.toBeNull();
    });
  });

  it('has one plan per service and vehicle type, as the shop rules require', () => {
    const scopes = STARTER_MAINTENANCE_RULES.map(
      (rule) => `${rule.serviceTypeName}|${rule.vehicleType}`
    );

    expect(new Set(scopes).size).toBe(scopes.length);
  });
});
