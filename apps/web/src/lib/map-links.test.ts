import { describe, expect, it } from 'vitest';

import { getDirectionsUrl, getMapEmbedUrl, getWazeUrl } from './map-links';

const shop = { latitude: -25.30401914925887, longitude: -57.631874731940364 };

describe('map links', () => {
  it('centers the embedded map on the shop and marks it', () => {
    const url = new URL(getMapEmbedUrl(shop));
    const [west, south, east, north] = (url.searchParams.get('bbox') ?? '').split(',').map(Number);

    expect(url.origin + url.pathname).toBe('https://www.openstreetmap.org/export/embed.html');
    expect(url.searchParams.get('marker')).toBe('-25.30401914925887,-57.631874731940364');
    expect(((west ?? 0) + (east ?? 0)) / 2).toBeCloseTo(shop.longitude, 10);
    expect(((south ?? 0) + (north ?? 0)) / 2).toBeCloseTo(shop.latitude, 10);
  });

  it('asks Google Maps for directions to the shop', () => {
    const url = new URL(getDirectionsUrl(shop));

    expect(url.searchParams.get('destination')).toBe('-25.30401914925887,-57.631874731940364');
    expect(url.searchParams.get('dir_action')).toBe('navigate');
  });

  it('opens Waze navigating to the shop', () => {
    const url = new URL(getWazeUrl(shop));

    expect(url.searchParams.get('ll')).toBe('-25.30401914925887,-57.631874731940364');
    expect(url.searchParams.get('navigate')).toBe('yes');
  });
});
