import { describe, expect, it } from 'vitest';

import type { MembershipRole } from '../domain/auth.js';

import { createChatTools, type ChatToolServices } from './assistant-chat-tools.js';

const nothing = {} as ChatToolServices;

describe('createChatTools', () => {
  it('does not run a tool the plan does not offer, as if it did not exist', async () => {
    const tools = createChatTools(nothing, {
      shopId: 'shop-1',
      role: 'owner',
      modules: ['workshop'],
    });

    expect(tools.definitions.map((tool) => tool.name)).not.toContain('list_appointments');
    await expect(tools.run('list_appointments', { view: 'pending' })).rejects.toThrow(
      'Unknown tool'
    );
    await expect(tools.run('list_maintenance_due', { view: 'attention' })).rejects.toThrow(
      'Unknown tool'
    );
    await expect(tools.run('delete_everything', {})).rejects.toThrow('Unknown tool');
  });

  // Claude and OpenAI run tools in strict mode: closed objects, every property listed as
  // required, and the optional ones nullable. Claude answered 400 without this.
  it('describes every tool in the strict shape Claude and OpenAI accept', () => {
    const tools = createChatTools(nothing, {
      shopId: 'shop-1',
      role: 'owner',
      modules: ['workshop', 'portal', 'maintenance'],
    });

    interface Schema {
      additionalProperties?: boolean;
      properties: Record<string, { type?: unknown; anyOf?: unknown } | undefined>;
      required: string[];
    }
    for (const tool of tools.definitions) {
      const schema = tool.input_schema as unknown as Schema;
      expect(schema.additionalProperties, tool.name).toBe(false);
      expect([...schema.required].sort(), tool.name).toEqual(Object.keys(schema.properties).sort());
    }
    const listOrders = tools.definitions.find((tool) => tool.name === 'list_orders');
    const schema = listOrders?.input_schema as unknown as Schema | undefined;
    // anyOf, not type: ['string', 'null']: Claude refuses an enum next to a type list.
    expect(schema?.properties['status']?.anyOf).toEqual([
      { type: 'string', enum: expect.arrayContaining(['received', 'waiting_parts']) as unknown },
      { type: 'null' },
    ]);
    expect(schema?.properties['status']?.type).toBeUndefined();
  });

  it('reads a null optional field as not given', async () => {
    const queries: unknown[] = [];
    const services = {
      orders: {
        list: (_shopId: string, query: unknown) => {
          queries.push(query);
          return Promise.resolve({ data: [], total: 0, page: 1, pageSize: 15 });
        },
      },
    } as unknown as ChatToolServices;
    const tools = createChatTools(services, { shopId: 'shop-1', role: 'owner', modules: [] });

    await tools.run('list_orders', {
      status: 'waiting_parts',
      search: null,
      customerId: null,
      vehicleId: null,
    });

    expect(queries[0]).toMatchObject({ status: 'waiting_parts' });
    expect(queries[0]).not.toHaveProperty('search');
  });

  it('reads the shop from the session even when the model sends another one', async () => {
    const shops: string[] = [];
    const services = {
      orders: {
        list: (shopId: string) => {
          shops.push(shopId);
          return Promise.resolve({ data: [], total: 0, page: 1, pageSize: 15 });
        },
      },
    } as unknown as ChatToolServices;
    const tools = createChatTools(services, {
      shopId: 'shop-1',
      role: 'front_desk',
      modules: [],
    });

    await tools.run('list_orders', { shopId: 'shop-2', role: 'owner' });

    expect(shops).toEqual(['shop-1']);
  });

  // The endpoints a proposal ends in: status is open to staff, the log and appointments need
  // front desk (the owner passes). A role the endpoints would refuse is not offered the tool.
  it.each([
    ['owner', ['propose_order_status', 'propose_log_note', 'propose_appointment_decline']],
    ['front_desk', ['propose_order_status', 'propose_log_note', 'propose_appointment_decline']],
    ['mechanic', ['propose_order_status']],
  ])('offers %s only the proposals its role may run', (role, offered) => {
    const tools = createChatTools(nothing, {
      shopId: 'shop-1',
      role: role as MembershipRole,
      modules: ['workshop', 'portal'],
    });

    const proposals = tools.definitions
      .map((tool) => tool.name)
      .filter((name) => name.startsWith('propose_'));

    expect(proposals).toEqual(expect.arrayContaining(offered));
    expect(proposals).toHaveLength(role === 'mechanic' ? 1 : 4);
  });

  it('does not run a proposal tool the role was not offered', async () => {
    const tools = createChatTools(nothing, {
      shopId: 'shop-1',
      role: 'mechanic' as MembershipRole,
      modules: ['workshop', 'portal'],
    });

    await expect(tools.run('propose_log_note', { orderId: 'o1', text: 'x' })).rejects.toThrow(
      'Unknown tool'
    );
    expect(tools.proposals.list()).toEqual([]);
  });
});
