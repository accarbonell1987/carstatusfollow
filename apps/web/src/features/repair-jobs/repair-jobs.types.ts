import { parseMoneyInput, REQUIRED_MESSAGE, type FieldErrors } from '@/shared';
import type { SearchOption } from '@/shared/components';
import type {
  RepairJob,
  RepairJobCreate,
  RepairJobUpdate,
  RepairStage,
  RepairStageCreate,
  RepairStageUpdate,
  RepairTemplate,
  RepairTemplateCreate,
  RepairTemplateStage,
} from '@/types/entities';

export type {
  RepairJob,
  RepairJobStatus,
  RepairStage,
  RepairTemplate,
  RepairTemplateStage,
} from '@/types/entities';

/** A stage as typed in a form. Plain strings keep every input controlled. */
export interface StageFormData {
  title: string;
  customerNote: string;
  isExternal: boolean;
  estimatedAmount: string;
  /** "2026-10-30" from a date input, or "". */
  estimatedEndDate: string;
}

export const EMPTY_STAGE_FORM: StageFormData = {
  title: '',
  customerNote: '',
  isExternal: false,
  estimatedAmount: '',
  estimatedEndDate: '',
};

/** The new-repair dialog: the repair and its first stages in one go. */
export interface RepairJobFormData {
  vehicle: SearchOption | null;
  title: string;
  summary: string;
  estimatedEndDate: string;
  areCostsVisible: boolean;
  stages: StageFormData[];
}

/** The fields people edit on a repair after it opens. */
export interface RepairDetailsFormData {
  title: string;
  summary: string;
  estimatedEndDate: string;
  areCostsVisible: boolean;
}

export function validateRepairDetailsForm(
  form: RepairDetailsFormData
): FieldErrors<RepairDetailsFormData> {
  return form.title.trim() === '' ? { title: REQUIRED_MESSAGE } : {};
}

export function validateSaveTemplateForm(form: {
  name: string;
  stageCount: number;
}): FieldErrors<{ name: string; stageCount: number }> {
  return {
    ...(form.name.trim() === '' ? { name: REQUIRED_MESSAGE } : {}),
    ...(form.stageCount === 0 ? { stageCount: 'Agregá al menos una etapa.' } : {}),
  };
}

export function validateHoldForm(form: { reason: string }): FieldErrors<{ reason: string }> {
  return form.reason.trim() === '' ? { reason: REQUIRED_MESSAGE } : {};
}

export function validateStageForm(form: StageFormData): FieldErrors<StageFormData> {
  return {
    ...(form.title.trim() === '' ? { title: REQUIRED_MESSAGE } : {}),
    ...(parseMoneyInput(form.estimatedAmount) === null
      ? { estimatedAmount: 'Ingresá un monto válido.' }
      : {}),
  };
}

export function isStageFormComplete(form: StageFormData): boolean {
  return Object.keys(validateStageForm(form)).length === 0;
}

export function validateRepairJobForm(form: RepairJobFormData): FieldErrors<RepairJobFormData> {
  return {
    ...(form.vehicle === null ? { vehicle: REQUIRED_MESSAGE } : {}),
    ...(form.title.trim() === '' ? { title: REQUIRED_MESSAGE } : {}),
    ...(form.stages.length === 0 || form.stages.some((stage) => !isStageFormComplete(stage))
      ? { stages: form.stages.length === 0 ? 'Agregá al menos una etapa.' : 'Completá las etapas.' }
      : {}),
  };
}

export function isRepairJobFormComplete(form: RepairJobFormData): boolean {
  return Object.keys(validateRepairJobForm(form)).length === 0;
}

export function toStageCreate(form: StageFormData): RepairStageCreate {
  return {
    title: form.title.trim(),
    customerNote: form.customerNote.trim() || null,
    isExternal: form.isExternal,
    estimatedAmount: toAmount(form.estimatedAmount),
    estimatedEndDate: form.estimatedEndDate || null,
  };
}

export function toStageUpdate(form: StageFormData): RepairStageUpdate {
  return toStageCreate(form);
}

export function toStageFormData(stage: RepairStage): StageFormData {
  return {
    title: stage.title,
    customerNote: stage.customerNote ?? '',
    isExternal: stage.isExternal,
    estimatedAmount: formatAmount(stage.estimatedAmount),
    estimatedEndDate: stage.estimatedEndDate ?? '',
  };
}

export function toRepairJobCreate(form: RepairJobFormData): RepairJobCreate {
  return {
    vehicleId: form.vehicle?.id ?? '',
    title: form.title.trim(),
    summary: form.summary.trim() || null,
    estimatedEndDate: form.estimatedEndDate || null,
    areCostsVisible: form.areCostsVisible,
    stages: form.stages.map(toStageCreate),
  };
}

export function toRepairDetailsForm(job: RepairJob): RepairDetailsFormData {
  return {
    title: job.title,
    summary: job.summary ?? '',
    estimatedEndDate: job.estimatedEndDate ?? '',
    areCostsVisible: job.areCostsVisible,
  };
}

export function toRepairJobUpdate(form: RepairDetailsFormData): RepairJobUpdate {
  return {
    title: form.title.trim(),
    summary: form.summary.trim() || null,
    estimatedEndDate: form.estimatedEndDate || null,
    areCostsVisible: form.areCostsVisible,
  };
}

/** The template dialog: a name and the stages a repair starts with. */
export interface RepairTemplateFormData {
  name: string;
  summary: string;
  stages: StageFormData[];
}

export const EMPTY_TEMPLATE_FORM: RepairTemplateFormData = {
  name: '',
  summary: '',
  stages: [EMPTY_STAGE_FORM],
};

export function validateTemplateForm(
  form: RepairTemplateFormData
): FieldErrors<RepairTemplateFormData> {
  return {
    ...(form.name.trim() === '' ? { name: REQUIRED_MESSAGE } : {}),
    ...(form.stages.length === 0 || form.stages.some((stage) => !isStageFormComplete(stage))
      ? { stages: form.stages.length === 0 ? 'Agregá al menos una etapa.' : 'Completá las etapas.' }
      : {}),
  };
}

export function isTemplateFormComplete(form: RepairTemplateFormData): boolean {
  return Object.keys(validateTemplateForm(form)).length === 0;
}

function toTemplateStageForm(stage: RepairTemplateStage): StageFormData {
  return {
    title: stage.title,
    customerNote: stage.customerNote ?? '',
    isExternal: stage.isExternal,
    estimatedAmount: formatAmount(stage.estimatedAmount),
    estimatedEndDate: '',
  };
}

export function toTemplateFormData(template: RepairTemplate): RepairTemplateFormData {
  return {
    name: template.name,
    summary: template.summary ?? '',
    stages: template.stages.map(toTemplateStageForm),
  };
}

export function toRepairTemplateCreate(form: RepairTemplateFormData): RepairTemplateCreate {
  return {
    name: form.name.trim(),
    summary: form.summary.trim() || null,
    // Dates belong to each repair, so a template keeps none.
    stages: form.stages.map((stage) => {
      const { estimatedEndDate: _date, ...rest } = toStageCreate(stage);
      return rest;
    }),
  };
}

/**
 * Starts the new-repair form from a template: its name, explanation and stages. The vehicle,
 * dates and the costs switch are the repair's own and stay as they are.
 */
export function applyTemplate(
  form: RepairJobFormData,
  template: RepairTemplate
): RepairJobFormData {
  return {
    ...form,
    title: template.name,
    summary: template.summary ?? form.summary,
    stages: template.stages.map(toTemplateStageForm),
  };
}

/** A template from a repair the shop already planned. Skipped stages were not part of the job. */
export function toTemplateFromRepair(job: RepairJob, name: string): RepairTemplateCreate {
  return {
    name: name.trim(),
    summary: job.summary,
    stages: job.stages
      .filter((stage) => !stage.isSkipped)
      .map((stage) => ({
        title: stage.title,
        customerNote: stage.customerNote,
        isExternal: stage.isExternal,
        estimatedAmount: stage.estimatedAmount,
      })),
  };
}

/** "1500,5" for the money inputs, "" without an estimate. */
function formatAmount(amount: number | null): string {
  return amount === null ? '' : String(amount).replace('.', ',');
}

/** A blank amount means "no estimate", not zero. */
function toAmount(text: string): number | null {
  return text.trim() === '' ? null : parseMoneyInput(text);
}

/**
 * The repair that needs looking at first: on hold or with a stage past its date, then the one
 * that has been in the shop longest.
 */
export function sortByAttention(jobs: RepairJob[], isLate: (job: RepairJob) => boolean) {
  const weight = (job: RepairJob) => (job.status === 'on_hold' || isLate(job) ? 0 : 1);
  return [...jobs].sort(
    (first, second) =>
      weight(first) - weight(second) || first.startedAt.localeCompare(second.startedAt)
  );
}

/** Spent per stage, in timeline order, for the costs bar and rows. */
export function costsByStage(job: RepairJob) {
  return job.stages.map((stage) => ({
    stage,
    spent: stage.order && stage.order.status !== 'cancelled' ? stage.order.total : 0,
  }));
}

/** Swaps a stage with its neighbour; the API takes the whole new order. */
export function moveStage(stages: RepairStage[], stageId: string, offset: -1 | 1): string[] {
  const ids = stages.map((stage) => stage.id);
  const from = ids.indexOf(stageId);
  const to = from + offset;
  if (from < 0 || to < 0 || to >= ids.length) {
    return ids;
  }
  const [moved] = ids.splice(from, 1);
  ids.splice(to, 0, moved ?? stageId);
  return ids;
}

/** What the shop tells the customer about the repair, ready to send by WhatsApp. */
export function describeRepairForCustomer(job: RepairJob, shopName: string): string {
  const vehicle = job.vehicle.plate
    ? `${job.vehicle.make} ${job.vehicle.model} patente ${job.vehicle.plate}`
    : `${job.vehicle.make} ${job.vehicle.model}`;
  const current = job.stages.find((stage) => stage.id === job.currentStageId);
  const news: Record<RepairJob['status'], string> = {
    active: current
      ? `La reparación de tu ${vehicle} va ${String(job.progress.done)} de ${String(job.progress.total)} etapas. Ahora: ${current.title}.`
      : `Seguimos con la reparación de tu ${vehicle}.`,
    on_hold: `La reparación de tu ${vehicle} está pausada${job.holdReason ? `: ${job.holdReason}` : ''}.`,
    finished: `Terminamos la reparación de tu ${vehicle}. Ya podés pasar a retirarlo.`,
    cancelled: `Te escribimos por la reparación de tu ${vehicle}.`,
  };
  return `Hola ${job.customer.name}, te escribimos de ${shopName}. ${news[job.status]} Podés ver el avance en el portal.`;
}
