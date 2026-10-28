import { describe, expect, it } from 'vitest';

import { MEMBERSHIP_ROLES } from './auth.js';
import { PLAN_MODULES, PLAN_RESOURCES } from './plan.js';
import { CARSTATUS_MANIFEST } from './product-manifest.js';

// The schema itself lives in core-platform; these hold the rules a typo would break here.
describe('CARSTATUS_MANIFEST', () => {
  const moduleIds = CARSTATUS_MANIFEST.modules.map((module) => module.id);

  it('declares one IAM module per plan module', () => {
    expect(moduleIds).toEqual(PLAN_MODULES.map((module) => `carstatus-${module}`));
  });

  it('only references declared modules from roles and plans', () => {
    const referenced = [
      ...CARSTATUS_MANIFEST.roles.flatMap((role) => role.modules),
      ...CARSTATUS_MANIFEST.plans.flatMap((plan) => plan.modules),
    ];
    expect(referenced.filter((id) => !moduleIds.includes(id))).toEqual([]);
  });

  it('declares the three shop roles the API reads from the token', () => {
    expect(CARSTATUS_MANIFEST.roles.map((role) => role.key)).toEqual(MEMBERSHIP_ROLES);
  });

  it('puts the workshop in every plan and has one default', () => {
    expect(
      CARSTATUS_MANIFEST.plans.every((plan) => plan.modules.includes('carstatus-workshop'))
    ).toBe(true);
    expect(CARSTATUS_MANIFEST.plans.filter((plan) => plan.isDefault === true)).toHaveLength(1);
  });

  // Widened: as a literal, TypeScript already knows which plans carry quotas.
  const plans: readonly { id: string; quotas?: readonly { resource: string }[] }[] =
    CARSTATUS_MANIFEST.plans;

  it('declares every resource the API caps, and quotas only name declared ones', () => {
    const keys: string[] = CARSTATUS_MANIFEST.resources.map((resource) => resource.key);
    expect(keys).toEqual(Object.values(PLAN_RESOURCES));
    const quoted = plans.flatMap((plan) => (plan.quotas ?? []).map((quota) => quota.resource));
    expect(quoted.filter((key) => !keys.includes(key))).toEqual([]);
  });

  it.each([PLAN_RESOURCES.users, PLAN_RESOURCES.orders])(
    'keeps %s uncapped only in Enterprise',
    (resource) => {
      const uncapped = plans.filter(
        (plan) => !(plan.quotas ?? []).some((quota) => quota.resource === resource)
      );
      expect(uncapped.map((plan) => plan.id)).toEqual(['carstatus-enterprise']);
    }
  );
});
