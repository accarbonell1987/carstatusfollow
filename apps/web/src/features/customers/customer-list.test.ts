import { describe, expect, it } from 'vitest';

import {
  describeCustomerKind,
  describeReach,
  hasCustomerFilters,
  NO_CUSTOMER_FILTERS,
  toCustomerFilterParams,
} from './customer-list';

describe('toCustomerFilterParams', () => {
  it('adds nothing while every filter is off', () => {
    expect(toCustomerFilterParams(NO_CUSTOMER_FILTERS)).toEqual({});
    expect(hasCustomerFilters(NO_CUSTOMER_FILTERS)).toBe(false);
  });

  it('turns each switch into the parameter the API reads', () => {
    expect(
      toCustomerFilterParams({
        kind: 'company',
        inShop: true,
        noEmailNotices: true,
        noPortal: true,
      })
    ).toEqual({ kind: 'company', inShop: 'true', noEmailNotices: 'true', noPortal: 'true' });
  });
});

describe('describeReach', () => {
  it('tells email, WhatsApp only and nobody apart', () => {
    expect(describeReach({ email: 'a@b.test', phone: null, notifyOptIn: true }).label).toBe(
      'Recibe avisos'
    );
    expect(describeReach({ email: 'a@b.test', phone: null, notifyOptIn: false }).label).toBe(
      'No quiere avisos'
    );
    expect(describeReach({ email: null, phone: '0981', notifyOptIn: true }).label).toBe(
      'Solo WhatsApp'
    );
    expect(describeReach({ email: null, phone: null, notifyOptIn: true })).toEqual({
      label: 'No se le puede avisar',
      tone: 'warning',
    });
  });
});

describe('describeCustomerKind', () => {
  it('adds the document when there is one', () => {
    expect(describeCustomerKind({ kind: 'company', documentId: '80012345-6' })).toBe(
      'Empresa · 80012345-6'
    );
    expect(describeCustomerKind({ kind: 'person', documentId: null })).toBe('Persona');
  });
});
