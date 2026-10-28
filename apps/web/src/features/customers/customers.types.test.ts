import { expect, it } from 'vitest';

import { validateCustomerForm, type CustomerFormData } from './customers.types';

const form: CustomerFormData = {
  kind: 'person',
  name: ' ',
  documentId: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
  notifyOptIn: false,
  marketingOptIn: false,
};

it('requires a nonblank name and clears the error as it is filled', () => {
  expect(validateCustomerForm(form)).toEqual({ name: 'Completá este campo.' });
  expect(validateCustomerForm({ ...form, name: 'Ana' })).toEqual({});
});
