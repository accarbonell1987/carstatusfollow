import { describe, expect, it } from 'vitest';

import { findNearestVehicleColor, getVehicleColorHex } from './vehicle-colors';

describe('findNearestVehicleColor', () => {
  it('names a picked color after the closest one in the palette', () => {
    expect(findNearestVehicleColor('#ffffff')?.name).toBe('Blanco');
    expect(findNearestVehicleColor('#000000')?.name).toBe('Negro');
    expect(findNearestVehicleColor('#c0c0c0')?.name).toBe('Gris plata');
    expect(findNearestVehicleColor('#ff0000')?.name).toBe('Rojo');
    expect(findNearestVehicleColor('#0000cc')?.name).toBe('Azul');
  });

  it('ignores what is not a hex color', () => {
    expect(findNearestVehicleColor('rojo')).toBeNull();
  });
});

describe('getVehicleColorHex', () => {
  it('finds the swatch of a saved name whatever its case', () => {
    expect(getVehicleColorHex('gris plata ')).toBe('#b8bcc2');
  });

  it('has no swatch for names outside the palette', () => {
    expect(getVehicleColorHex('Tornasolado')).toBeNull();
    expect(getVehicleColorHex(null)).toBeNull();
  });
});
