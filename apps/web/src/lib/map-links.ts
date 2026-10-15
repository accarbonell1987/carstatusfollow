/**
 * Links to public maps for a point. OpenStreetMap's embed needs no API key and no script,
 * so the map is a plain iframe; Google Maps is where most customers ask for directions.
 */

interface Point {
  latitude: number;
  longitude: number;
}

/** Half the side of the box the embed shows around the point: a few blocks. */
const SPAN_DEGREES = 0.004;

export function getMapEmbedUrl({ latitude, longitude }: Point): string {
  const box = [
    longitude - SPAN_DEGREES,
    latitude - SPAN_DEGREES,
    longitude + SPAN_DEGREES,
    latitude + SPAN_DEGREES,
  ].join(',');
  const query = new URLSearchParams({
    bbox: box,
    layer: 'mapnik',
    marker: `${String(latitude)},${String(longitude)}`,
  });
  return `https://www.openstreetmap.org/export/embed.html?${query.toString()}`;
}

/** Google Maps straight into navigation: on a phone it opens the app ready to go. */
export function getDirectionsUrl({ latitude, longitude }: Point): string {
  const query = new URLSearchParams({
    api: '1',
    destination: `${String(latitude)},${String(longitude)}`,
    dir_action: 'navigate',
  });
  return `https://www.google.com/maps/dir/?${query.toString()}`;
}

/** The same trip in Waze, which many drivers in the region use instead. */
export function getWazeUrl({ latitude, longitude }: Point): string {
  const query = new URLSearchParams({
    ll: `${String(latitude)},${String(longitude)}`,
    navigate: 'yes',
  });
  return `https://waze.com/ul?${query.toString()}`;
}
