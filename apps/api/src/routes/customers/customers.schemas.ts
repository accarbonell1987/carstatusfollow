import { z } from '@hono/zod-openapi';

import type { Customer, CustomerInput } from '../../domain/customer.js';
import { optionalText, pageSchema } from '../../lib/shared-schemas.js';

const CustomerKindSchema = z.enum(['person', 'company']);

export const CustomerSchema = z
  .object({
    id: z.string(),
    kind: CustomerKindSchema,
    name: z.string().openapi({ example: 'María González' }),
    documentId: z.string().nullable(),
    phone: z.string().nullable().openapi({ example: '+54 9 11 5555-1234' }),
    email: z.string().nullable(),
    address: z.string().nullable(),
    notes: z.string().nullable(),
    notifyOptIn: z.boolean(),
    marketingOptIn: z.boolean(),
    vehicleCount: z.number().int(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('Customer');

export const CreateCustomerSchema = z
  .object({
    kind: CustomerKindSchema.default('person'),
    name: z.string().trim().min(1).max(200),
    documentId: optionalText(50),
    phone: optionalText(50),
    email: z.string().trim().email().max(200).nullable().optional().or(z.literal('')),
    address: optionalText(300),
    notes: optionalText(2000),
    notifyOptIn: z.boolean().default(true),
    marketingOptIn: z.boolean().default(false),
  })
  .openapi('CreateCustomer');

export const UpdateCustomerSchema = CreateCustomerSchema.partial().openapi('UpdateCustomer');

export const CustomerResponseSchema = z
  .object({ success: z.literal(true), data: CustomerSchema })
  .openapi('CustomerResponse');

export const CustomerPageResponseSchema = z
  .object({ success: z.literal(true), data: pageSchema(CustomerSchema) })
  .openapi('CustomerPageResponse');

export function toCustomerDto(customer: Customer): z.infer<typeof CustomerSchema> {
  return {
    ...customer,
    createdAt: customer.createdAt.toISOString(),
    updatedAt: customer.updatedAt.toISOString(),
  };
}

type CreateCustomerBody = z.infer<typeof CreateCustomerSchema>;

export function toCustomerInput(body: CreateCustomerBody): CustomerInput {
  return {
    kind: body.kind,
    name: body.name,
    documentId: body.documentId ?? null,
    phone: body.phone ?? null,
    email: body.email ?? null,
    address: body.address ?? null,
    notes: body.notes ?? null,
    notifyOptIn: body.notifyOptIn,
    marketingOptIn: body.marketingOptIn,
  };
}

/** Keeps only the fields the body actually carried, so a partial update leaves the rest. */
export function toCustomerChanges(
  body: z.infer<typeof UpdateCustomerSchema>
): Partial<CustomerInput> {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined));
}
