import type { HttpHelpers } from '@core/core/services';
import { describe, expect, it, vi } from 'vitest';

import { createVehicleExtensions } from './vehicle.extensions';

function setup() {
  let clock = 0;
  const get = vi.fn((path: string) => {
    const ids = new URLSearchParams(path.split('?')[1]).get('ids')?.split(',') ?? [];
    return Promise.resolve(
      Object.fromEntries(ids.filter((id) => id !== 'bare').map((id) => [id, `https://s/${id}`]))
    );
  });
  const http = { get, put: vi.fn(), delete: vi.fn() } as unknown as HttpHelpers;
  const vehicles = createVehicleExtensions(vi.fn(), vi.fn(), () => clock)(http, '/vehicles');
  return {
    vehicles,
    get,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

describe('vehicle covers', () => {
  // Moving between screens shows the covers at once and keeps the links the browser cached.
  it('asks only for the vehicles it has not seen lately', async () => {
    const { vehicles, get } = setup();

    await vehicles.covers(['a', 'b']);
    const second = await vehicles.covers(['b', 'c', 'bare']);

    expect(second).toEqual({ b: 'https://s/b', c: 'https://s/c' });
    expect(get).toHaveBeenLastCalledWith('/vehicle-covers?ids=c,bare');
    await vehicles.covers(['bare']);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('asks again after half an hour', async () => {
    const { vehicles, get, advance } = setup();

    await vehicles.covers(['a']);
    advance(30 * 60 * 1000);
    await vehicles.covers(['a']);

    expect(get).toHaveBeenCalledTimes(2);
  });

  it('forgets a vehicle whose photos changed', async () => {
    const { vehicles, get } = setup();

    await vehicles.covers(['a', 'b']);
    await vehicles.setCover('a', 'p2');
    await vehicles.covers(['a', 'b']);

    expect(get).toHaveBeenLastCalledWith('/vehicle-covers?ids=a');
  });
});
