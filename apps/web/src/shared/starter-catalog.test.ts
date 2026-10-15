import { describe, expect, it } from 'vitest';

import {
  describeStarterCatalogPreview,
  describeStarterCatalogResult,
  hasStarterCatalogAdditions,
} from './starter-catalog';

const summary = (serviceTypes: number, parts: number, rules: number) => ({
  serviceTypes: { added: serviceTypes, skipped: 0 },
  parts: { added: parts, skipped: 0 },
  rules: { added: rules, skipped: 0 },
});

describe('starter catalog texts', () => {
  it('counts what will be added and promises not to touch the rest', () => {
    expect(describeStarterCatalogPreview(summary(30, 1, 40))).toBe(
      'Se van a agregar 30 servicios, 1 repuesto y 40 planes (apagados). No se modifica nada de lo que ya cargaste.'
    );
  });

  it('says so when there is nothing left to add', () => {
    expect(hasStarterCatalogAdditions(summary(0, 0, 0))).toBe(false);
    expect(describeStarterCatalogPreview(summary(0, 0, 0))).toBe(
      'Ya tenés todo el catálogo sugerido cargado. No hay nada para agregar.'
    );
  });

  it('reports what a load added', () => {
    expect(describeStarterCatalogResult(summary(1, 2, 1))).toBe(
      'Se agregaron 1 servicio, 2 repuestos y 1 plan (apagados). Poné tus precios y prendé los planes que uses.'
    );
  });
});
