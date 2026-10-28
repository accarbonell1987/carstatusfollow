import { describe, expect, it } from 'vitest';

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
});
