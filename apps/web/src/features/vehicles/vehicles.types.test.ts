import { describe, expect, it } from 'vitest';

import { EMPTY_VEHICLE_FORM, MAX_VEHICLE_PHOTOS } from './vehicles.constants';
import {
  isVehicleFormComplete,
  newVehicleFormFor,
  toVehicleCreate,
  validateVehicleForm,
  type VehicleFormData,
} from './vehicles.types';

const photo = () => new File([new Uint8Array(4)], 'frente.jpg', { type: 'image/jpeg' });

const filledForm: VehicleFormData = {
  ...EMPTY_VEHICLE_FORM,
  owner: { id: 'customer-1', name: 'Ana' },
  make: 'Fiat',
  model: 'Cronos',
  photos: [photo()],
};

describe('newVehicleFormFor', () => {
  it('starts a blank vehicle already owned by the customer', () => {
    const form = newVehicleFormFor({ id: 'customer-7', name: 'Ana P\u00e9rez' });

    expect(form).toEqual({
      ...EMPTY_VEHICLE_FORM,
      owner: { id: 'customer-7', name: 'Ana P\u00e9rez' },
    });
    expect(toVehicleCreate(form).customerId).toBe('customer-7');
  });

  it('gives each form its own photo list', () => {
    const form = newVehicleFormFor({ id: 'customer-7', name: 'Ana P\u00e9rez' });

    expect(form.photos).not.toBe(EMPTY_VEHICLE_FORM.photos);
  });
});

describe('isVehicleFormComplete', () => {
  it('asks a new vehicle for at least one photo', () => {
    expect(isVehicleFormComplete(filledForm, false)).toBe(true);
    expect(isVehicleFormComplete({ ...filledForm, photos: [] }, false)).toBe(false);
  });

  it('refuses more photos than the API takes', () => {
    const photos = Array.from({ length: MAX_VEHICLE_PHOTOS + 1 }, photo);

    expect(isVehicleFormComplete({ ...filledForm, photos }, false)).toBe(false);
  });

  it('leaves photos out of an edit, which manages them on the vehicle page', () => {
    expect(isVehicleFormComplete({ ...filledForm, photos: [] }, true)).toBe(true);
  });

  it('still needs owner, make and model', () => {
    expect(isVehicleFormComplete({ ...filledForm, owner: null }, false)).toBe(false);
    expect(isVehicleFormComplete({ ...filledForm, model: '  ' }, true)).toBe(false);
  });
});

describe('validateVehicleForm', () => {
  it('reports every missing field and photo limits, but ignores photos on edits', () => {
    expect(validateVehicleForm(EMPTY_VEHICLE_FORM, false)).toEqual({
      owner: 'Completá este campo.',
      make: 'Completá este campo.',
      model: 'Completá este campo.',
      photos: 'Agregá al menos una foto.',
    });
    expect(
      validateVehicleForm(
        { ...filledForm, photos: Array.from({ length: MAX_VEHICLE_PHOTOS + 1 }, photo) },
        false
      ).photos
    ).toBeTruthy();
    expect(validateVehicleForm({ ...filledForm, photos: [] }, true)).toEqual({});
  });
});

describe('toVehicleCreate', () => {
  it('sends the fields without the photos, which travel as files', () => {
    const created = toVehicleCreate({ ...filledForm, year: '2021', plate: '' });

    expect(created).toMatchObject({ customerId: 'customer-1', year: 2021, plate: null });
    expect(created).not.toHaveProperty('photos');
  });
});
