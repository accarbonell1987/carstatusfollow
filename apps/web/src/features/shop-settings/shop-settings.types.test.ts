import { describe, expect, it } from 'vitest';

import { parseLocation, toShopContact, toShopFormData } from './shop-settings.types';

const formData = {
  name: 'CBEN Service',
  slogan: 'Todo en un solo lugar',
  address: 'Félix Bogado 545 casi Haití',
  phone: '0974 110-217',
  location: '-25.30401914925887, -57.631874731940364',
};

describe('shop settings form', () => {
  it('reads a point as Google Maps copies it', () => {
    expect(parseLocation('-25.30401914925887, -57.631874731940364')).toEqual({
      latitude: -25.30401914925887,
      longitude: -57.631874731940364,
    });
    expect(parseLocation('  ')).toBeNull();
  });

  it('flags anything that is not a point on Earth', () => {
    expect(parseLocation('-25.3')).toBeUndefined();
    expect(parseLocation('-25.3, ')).toBeUndefined();
    expect(parseLocation('abc, -57.6')).toBeUndefined();
    expect(parseLocation('-95, -57.6')).toBeUndefined();
    expect(parseLocation('-25.3, 190')).toBeUndefined();
  });

  it('builds the payload, and none while the name or the point is wrong', () => {
    expect(toShopContact(formData)).toEqual({
      ...formData,
      location: { latitude: -25.30401914925887, longitude: -57.631874731940364 },
    });
    expect(toShopContact({ ...formData, location: '' })).toMatchObject({ location: null });
    expect(toShopContact({ ...formData, name: ' ' })).toBeNull();
    expect(toShopContact({ ...formData, location: '-25.3' })).toBeNull();
  });

  it('round-trips a saved shop into the form', () => {
    const shop = {
      ...formData,
      location: { latitude: -25.30401914925887, longitude: -57.631874731940364 },
      currency: 'PYG',
      timezone: 'America/Asuncion',
    };

    expect(toShopFormData(shop)).toEqual(formData);
    expect(toShopFormData({ ...shop, slogan: null, location: null })).toMatchObject({
      slogan: '',
      location: '',
    });
  });
});
