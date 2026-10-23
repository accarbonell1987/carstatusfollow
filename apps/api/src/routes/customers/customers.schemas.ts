import { z } from '@hono/zod-openapi';

import type { Customer, CustomerInput } from '../../domain/customer.js';
import { optionalText, PageQuerySchema, pageSchema, toChanges } from '../../lib/shared-schemas.js';

const CustomerKindSchema = z.enum(['person', 'company']);

/** A switch in the query: `true` turns the filter on; anything else leaves it off. */
const OnlyWhenTrueSchema = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => (value === 'true' ? (true as const) : undefined));

export const CustomerQuerySchema = PageQuerySchema.extend({
  kind: CustomerKindSchema.optional(),
  inShop: OnlyWhenTrueSchema.openapi({ description: 'Only customers with a vehicle at the shop' }),
  noEmailNotices: OnlyWhenTrueSchema.openapi({
    description: 'Only customers a status email cannot reach: no email, or no consent',
  }),
  noPortal: OnlyWhenTrueSchema.openapi({
    description: 'Only customers who never opened the portal',
  }),
  unreachable: OnlyWhenTrueSchema.openapi({
    description: 'Only customers with no phone and no email',
  }),
});

export const CustomerSchema = z
  .object({
    id: z.string(),
    kind: CustomerKindSchema,
    name: z.string().openapi({ example: 'María González' }),
    documentId: z.string().nullable(),
    phone: z.string().nullable().openapi({ example: '+595 981 123 456' }),
    email: z.string().nullable(),
    address: z.string().nullable(),
    notes: z.string().nullable(),
    notifyOptIn: z.boolean(),
    marketingOptIn: z.boolean(),
    vehicleCount: z.number().int(),
    activity: z
      .object({
        lastVisitAt: z.string().datetime().nullable(),
        ordersInShop: z.number().int(),
        hasUsedPortal: z.boolean(),
      })
      .openapi({ description: 'Their last visit, orders at the shop now and portal use' }),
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
    activity: {
      ...customer.activity,
      lastVisitAt: customer.activity.lastVisitAt?.toISOString() ?? null,
    },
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

export function toCustomerChanges(
  body: z.infer<typeof UpdateCustomerSchema>
): Partial<CustomerInput> {
  return toChanges(body);
}
