import { expect, it } from 'vitest';

import {
  EMPTY_PART_FORM,
  EMPTY_SERVICE_TYPE_FORM,
  validatePartForm,
  validateServiceTypeForm,
} from './catalog-forms';

it('marks missing part fields and accepts a complete part', () => {
  expect(validatePartForm(EMPTY_PART_FORM)).toEqual({ name: 'Completá este campo.' });
  expect(validatePartForm({ ...EMPTY_PART_FORM, name: 'Filtro', unitPrice: '0' })).toEqual({});
});

it('marks missing service fields and accepts a complete service', () => {
  expect(validateServiceTypeForm(EMPTY_SERVICE_TYPE_FORM)).toEqual({
    name: 'Completá este campo.',
  });
  expect(
    validateServiceTypeForm({
      ...EMPTY_SERVICE_TYPE_FORM,
      name: 'Trabajo',
      defaultLaborPrice: '100',
    })
  ).toEqual({});
});

it('keeps a blank price allowed, as before: it is saved as 0 and shows as "Sin precio"', () => {
  expect(validatePartForm({ ...EMPTY_PART_FORM, name: 'Filtro', unitPrice: '' })).toEqual({});
  expect(
    validateServiceTypeForm({ ...EMPTY_SERVICE_TYPE_FORM, name: 'Trabajo', defaultLaborPrice: '' })
  ).toEqual({});
});

it('marks a price that is not an amount', () => {
  expect(validatePartForm({ ...EMPTY_PART_FORM, name: 'Filtro', unitPrice: 'abc' })).toEqual({
    unitPrice: 'Escribí un precio válido.',
  });
  expect(
    validateServiceTypeForm({
      ...EMPTY_SERVICE_TYPE_FORM,
      name: 'Trabajo',
      defaultLaborPrice: 'abc',
    })
  ).toEqual({ defaultLaborPrice: 'Escribí un precio válido.' });
});
