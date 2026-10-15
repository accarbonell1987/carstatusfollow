/**
 * Car colors as shops name them. The vehicle keeps the name as text (it was always free text),
 * so the palette only helps write it the same way every time and draws its swatch.
 */
export interface VehicleColor {
  name: string;
  hex: string;
}

export const vehicleColors: VehicleColor[] = [
  { name: 'Blanco', hex: '#f5f5f5' },
  { name: 'Negro', hex: '#111111' },
  { name: 'Gris plata', hex: '#b8bcc2' },
  { name: 'Gris oscuro', hex: '#55595e' },
  { name: 'Rojo', hex: '#c0161c' },
  { name: 'Bordó', hex: '#6d1a24' },
  { name: 'Azul', hex: '#1f4fa3' },
  { name: 'Azul oscuro', hex: '#16233f' },
  { name: 'Celeste', hex: '#7fb7e0' },
  { name: 'Verde', hex: '#2e7d32' },
  { name: 'Amarillo', hex: '#f2c418' },
  { name: 'Naranja', hex: '#e8701a' },
  { name: 'Marrón', hex: '#6b4a2f' },
  { name: 'Beige', hex: '#d8c7a3' },
  { name: 'Dorado', hex: '#b8962e' },
  { name: 'Violeta', hex: '#6a3d9a' },
];

function toRgb(hex: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match?.[1]) {
    return null;
  }
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** The palette color closest to a picked one, so a free pick still saves a common name. */
export function findNearestVehicleColor(hex: string): VehicleColor | null {
  const picked = toRgb(hex);
  if (!picked) {
    return null;
  }
  let nearest: VehicleColor | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const color of vehicleColors) {
    const rgb = toRgb(color.hex);
    if (!rgb) {
      continue;
    }
    // Weighted RGB distance: close enough to how people see color differences for 16 names.
    const distance =
      2 * (rgb[0] - picked[0]) ** 2 + 4 * (rgb[1] - picked[1]) ** 2 + 3 * (rgb[2] - picked[2]) ** 2;
    if (distance < nearestDistance) {
      nearest = color;
      nearestDistance = distance;
    }
  }
  return nearest;
}

/** The swatch for a saved name, ignoring case and spaces; null for names outside the palette. */
export function getVehicleColorHex(name: string | null | undefined): string | null {
  const wanted = name?.trim().toLocaleLowerCase('es') ?? '';
  if (wanted === '') {
    return null;
  }
  return vehicleColors.find((color) => color.name.toLocaleLowerCase('es') === wanted)?.hex ?? null;
}
