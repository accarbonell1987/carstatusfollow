import type { StarterCatalogSummary } from '@/types/entities';

function countOf(amount: number, singular: string, plural: string): string {
  return `${String(amount)} ${amount === 1 ? singular : plural}`;
}

/** "30 servicios, 38 repuestos, 40 planes (apagados) y 9 plantillas de reparación". */
function describeAdditions({
  serviceTypes,
  parts,
  rules,
  repairTemplates,
}: StarterCatalogSummary): string {
  return [
    `${countOf(serviceTypes.added, 'servicio', 'servicios')}, `,
    `${countOf(parts.added, 'repuesto', 'repuestos')}, `,
    `${countOf(rules.added, 'plan', 'planes')} (apagados) y `,
    countOf(repairTemplates.added, 'plantilla de reparación', 'plantillas de reparación'),
  ].join('');
}

/** Whether loading would add anything at all; when not, there is nothing to confirm. */
export function hasStarterCatalogAdditions({
  serviceTypes,
  parts,
  rules,
  repairTemplates,
}: StarterCatalogSummary): boolean {
  return serviceTypes.added + parts.added + rules.added + repairTemplates.added > 0;
}

/** The confirmation text: what will be added, and the promise that nothing is overwritten. */
export function describeStarterCatalogPreview(summary: StarterCatalogSummary): string {
  if (!hasStarterCatalogAdditions(summary)) {
    return 'Ya tenés todo el catálogo sugerido cargado. No hay nada para agregar.';
  }
  return `Se van a agregar ${describeAdditions(summary)}. No se modifica nada de lo que ya cargaste.`;
}

/** The toast after loading. */
export function describeStarterCatalogResult(summary: StarterCatalogSummary): string {
  if (!hasStarterCatalogAdditions(summary)) {
    return 'No había nada nuevo para agregar.';
  }
  return `Se agregaron ${describeAdditions(summary)}. Poné tus precios y prendé los planes que uses.`;
}
