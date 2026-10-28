/**
 * The rules behind the reception screen: what the assistant's draft fills in, whether the
 * visit opens as an order or a repair, the estimate and what the right column summarizes.
 * Kept apart from React so they are testable.
 */
import type { OpenOrderFormData, OrderDraft } from './service-orders.types';

import { fuelLevelLabels, formatMoney, type IntakeFormData, type PreparedPhoto } from '@/shared';
import type {
  DamageZone,
  IntakeFormState,
  IntakeProposalItem,
  RepairJobCreate,
  RepairTemplate,
} from '@/types/entities';

/** An order for a visit of one day; a repair for a long job split into stages. */
export type ReceptionKind = 'order' | 'repair';

/** Orders keep up to 30 photos (the API's limit); the assistant looks at the first ten. */
export const MAX_RECEPTION_PHOTOS = 30;

/** A photo of how the vehicle came in, already shrunk, with a local preview. */
export interface ReceptionPhoto {
  id: string;
  prepared: PreparedPhoto;
  previewUrl: string;
  /** The part of the vehicle it shows, tagged when it was picked; null when skipped. */
  zone: DamageZone | null;
}

/** The first stage of a repair opened without a template: this visit is where it starts. */
export const FIRST_REPAIR_STAGE_TITLE = 'Diagnóstico';

/** A repair title is one line; a long complaint is cut at a word. */
const MAX_REPAIR_TITLE_LENGTH = 80;

/** The assistant proposes a repair when a template of stages fits; the person has the last word. */
export function suggestReceptionKind(draft: OrderDraft | null): ReceptionKind {
  return draft?.proposal.repairTemplate ? 'repair' : 'order';
}

/** Why the preview opens what it opens, in the words the person reads under the switch. */
export function describeReceptionKind(
  kind: ReceptionKind,
  suggested: ReceptionKind,
  templateName: string | null
): string {
  if (kind === 'order') {
    return suggested === 'order'
      ? 'Un trabajo de un día: alcanza con una orden. Si tocás Reparación, se arma por etapas.'
      : 'Elegiste una orden suelta: la IA sugería una reparación por etapas.';
  }
  const stages = templateName
    ? `con las etapas de la plantilla «${templateName}»`
    : 'con una primera etapa de diagnóstico';
  return `Se abre una reparación ${stages}, y esta recepción queda como la orden de la primera etapa.`;
}

/** What the draft wrote wins; what it left empty keeps what the person already wrote. */
function mergeIntake(current: IntakeFormData, drafted: IntakeFormData): IntakeFormData {
  return {
    fuelLevel: drafted.fuelLevel ?? current.fuelLevel,
    warningLights: drafted.warningLights.length > 0 ? drafted.warningLights : current.warningLights,
    damageZones: drafted.damageZones.length > 0 ? drafted.damageZones : current.damageZones,
    priorDamage: drafted.priorDamage || current.priorDamage,
    belongings: drafted.belongings || current.belongings,
    observations: drafted.observations || current.observations,
  };
}

/**
 * Pours the assistant's form into the one on screen. The person may have picked the vehicle
 * or filled a box before asking: the draft only replaces what it actually found.
 */
export function mergeDraftForm(
  current: OpenOrderFormData,
  drafted: OpenOrderFormData
): OpenOrderFormData {
  return {
    vehicle: drafted.vehicle ?? current.vehicle,
    odometerIn: drafted.odometerIn || current.odometerIn,
    complaint: drafted.complaint || current.complaint,
    intake: mergeIntake(current.intake, drafted.intake),
    draft: drafted.draft,
  };
}

/** What the person already has wins; the draft only fills what is empty. */
function fillEmptyIntake(current: IntakeFormData, drafted: IntakeFormData): IntakeFormData {
  return {
    fuelLevel: current.fuelLevel ?? drafted.fuelLevel,
    warningLights: current.warningLights.length > 0 ? current.warningLights : drafted.warningLights,
    damageZones: current.damageZones.length > 0 ? current.damageZones : drafted.damageZones,
    priorDamage: current.priorDamage || drafted.priorDamage,
    belongings: current.belongings || drafted.belongings,
    observations: current.observations || drafted.observations,
  };
}

/** The same suggestion in two drafts: the same catalog entry, or the same words. */
function isSameItem(a: IntakeProposalItem, b: IntakeProposalItem): boolean {
  const catalogId = (item: IntakeProposalItem) => item.serviceTypeId ?? item.partId;
  const id = catalogId(a);
  return id === null
    ? catalogId(b) === null &&
        a.description.trim().toLowerCase() === b.description.trim().toLowerCase()
    : id === catalogId(b);
}

/**
 * The second pass, after the person answered the assistant's questions: the draft fills only
 * the EMPTY boxes, items the person unchecked stay unchecked when they come back, and new
 * items come selected. The first pass keeps using `mergeDraftForm`.
 */
export function mergeDraftFillingEmpty(
  current: OpenOrderFormData,
  drafted: OpenOrderFormData
): OpenOrderFormData {
  const before = current.draft;
  const selectedItems = (drafted.draft?.proposal.items ?? []).flatMap((item, index) => {
    const known = before?.proposal.items.findIndex((old) => isSameItem(old, item)) ?? -1;
    return known < 0 || before?.selectedItems.includes(known) ? [index] : [];
  });
  return {
    vehicle: current.vehicle ?? drafted.vehicle,
    odometerIn: current.odometerIn || drafted.odometerIn,
    complaint: current.complaint || drafted.complaint,
    intake: fillEmptyIntake(current.intake, drafted.intake),
    draft: drafted.draft ? { ...drafted.draft, selectedItems } : null,
  };
}

/** What the API takes of each free text and of the odometer; more would refuse the draft. */
const MAX_FORM_STATE_TEXT_LENGTH = 2000;
const MAX_FORM_STATE_ODOMETER = 99_999_999;

const typedText = (value: string): string | undefined => {
  const text = value.trim().slice(0, MAX_FORM_STATE_TEXT_LENGTH);
  return text === '' ? undefined : text;
};

/**
 * What the person already filled before asking the assistant, in the names its answer uses,
 * so it builds on those values instead of guessing them again. Null when nothing is filled.
 */
export function toDraftFormState(form: OpenOrderFormData): IntakeFormState | null {
  const { intake } = form;
  const digits = form.odometerIn.replace(/\D/g, '');
  const odometer = digits === '' ? undefined : Math.min(Number(digits), MAX_FORM_STATE_ODOMETER);
  const complaint = typedText(form.complaint);
  const priorDamage = typedText(intake.priorDamage);
  const belongings = typedText(intake.belongings);
  const observations = typedText(intake.observations);
  const typedIntake: NonNullable<IntakeFormState['intake']> = {
    ...(intake.fuelLevel ? { fuelLevel: intake.fuelLevel } : {}),
    ...(intake.warningLights.length > 0 ? { warningLights: intake.warningLights } : {}),
    ...(intake.damageZones.length > 0 ? { damageZones: intake.damageZones } : {}),
    ...(priorDamage === undefined ? {} : { priorDamage }),
    ...(belongings === undefined ? {} : { belongings }),
    ...(observations === undefined ? {} : { observations }),
  };
  const state: IntakeFormState = {
    ...(complaint === undefined ? {} : { complaint }),
    ...(odometer === undefined ? {} : { odometer }),
    ...(Object.keys(typedIntake).length > 0 ? { intake: typedIntake } : {}),
  };
  return Object.keys(state).length > 0 ? state : null;
}

/** The estimate of the items the person kept, and how many still need a price. */
export function estimateDraft(draft: OrderDraft | null): { total: number; unpriced: number } {
  if (!draft) {
    return { total: 0, unpriced: 0 };
  }
  return draft.proposal.items
    .filter((_item, index) => draft.selectedItems.includes(index))
    .reduce(
      (estimate, item) =>
        item.unitPrice === null
          ? { ...estimate, unpriced: estimate.unpriced + 1 }
          : { ...estimate, total: estimate.total + item.unitPrice * item.quantity },
      { total: 0, unpriced: 0 }
    );
}

export function describeEstimate(draft: OrderDraft | null, currency: string): string {
  const { total, unpriced } = estimateDraft(draft);
  const amount = formatMoney(total, currency);
  if (unpriced === 0) {
    return amount;
  }
  return `${amount} + ${String(unpriced)} sin precio`;
}

function toRepairTitle(complaint: string): string | null {
  const line = complaint.trim().split('\n')[0]?.trim() ?? '';
  if (line === '') {
    return null;
  }
  if (line.length <= MAX_REPAIR_TITLE_LENGTH) {
    return line;
  }
  const cut = line.slice(0, MAX_REPAIR_TITLE_LENGTH);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * The repair a reception opens: the template's stages when the assistant found one, or a
 * single diagnosis stage that this visit's order will belong to.
 */
export function toRepairJobCreate(
  vehicleId: string,
  complaint: string,
  template: RepairTemplate | null
): RepairJobCreate {
  return {
    vehicleId,
    title: template?.name ?? toRepairTitle(complaint) ?? 'Reparación',
    summary: complaint.trim() || (template?.summary ?? null),
    stages: template
      ? template.stages.map((stage) => ({
          title: stage.title,
          customerNote: stage.customerNote,
          isExternal: stage.isExternal,
          estimatedAmount: stage.estimatedAmount,
        }))
      : [{ title: FIRST_REPAIR_STAGE_TITLE }],
  };
}

export interface ReceptionSummaryRow {
  label: string;
  value: string;
}

const kmFormat = new Intl.NumberFormat('es-AR');

/** The right column's summary: one line per box, so nothing is missed before opening. */
export function summarizeReceptionForm(
  form: OpenOrderFormData,
  photoCount: number
): ReceptionSummaryRow[] {
  const odometer = Number(form.odometerIn.replace(/\D/g, ''));
  const { intake } = form;
  const count = (n: number, one: string, many: string) =>
    n === 0 ? 'Ninguno' : `${String(n)} ${n === 1 ? one : many}`;
  return [
    {
      label: 'Kilometraje',
      value: form.odometerIn.trim() === '' ? 'Sin cargar' : `${kmFormat.format(odometer)} km`,
    },
    {
      label: 'Combustible',
      value: intake.fuelLevel ? fuelLevelLabels[intake.fuelLevel] : 'Sin cargar',
    },
    { label: 'Testigos', value: count(intake.warningLights.length, 'encendido', 'encendidos') },
    { label: 'Daños previos', value: count(intake.damageZones.length, 'marcado', 'marcados') },
    { label: 'Fotos', value: photoCount === 0 ? 'Ninguna' : String(photoCount) },
    { label: 'Deja', value: intake.belongings.trim() || 'Nada anotado' },
  ];
}

/** What the shop tells the customer on WhatsApp while the vehicle is still at the counter. */
export function describeArrivalForCustomer(
  customerName: string,
  vehicle: { make: string; model: string; plate: string | null },
  shopName: string
): string {
  const name = `${vehicle.make} ${vehicle.model}`;
  const which = vehicle.plate ? `${name} patente ${vehicle.plate}` : name;
  return `Hola ${customerName}, te escribimos de ${shopName}. Ya recibimos tu ${which}. Te avisamos cuando tengamos novedades.`;
}
