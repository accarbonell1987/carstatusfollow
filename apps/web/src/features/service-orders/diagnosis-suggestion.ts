import type {
  DiagnosisFindingSeverity,
  DiagnosisSuggestedItem,
  DiagnosisSuggestion,
  ServiceOrderItemCreate,
} from '@/types/entities';

/** What the API takes for an order's diagnosis. */
export const MAX_DIAGNOSIS_LENGTH = 4000;

export const severityLabels: Record<DiagnosisFindingSeverity, string> = {
  urgent: 'Urgente',
  soon: 'Pronto',
  monitor: 'Vigilar',
};

const severityRank: Record<DiagnosisFindingSeverity, number> = { urgent: 0, soon: 1, monitor: 2 };

/**
 * The order has no field for findings, so they go under the diagnosis as a short list, the
 * most urgent first (the sort is stable: equal severities keep the assistant's order).
 */
export function formatDiagnosisWithFindings(
  diagnosis: string,
  findings: DiagnosisSuggestion['findings']
): string {
  const text = diagnosis.trim();
  if (findings.length === 0) {
    return text;
  }
  const list = [...findings]
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity])
    .map((finding) => `- ${severityLabels[finding.severity]}: ${finding.description}`)
    .join('\n');
  return `${text === '' ? '' : `${text}\n\n`}Hallazgos:\n${list}`;
}

export function toSuggestedItemCreate(item: DiagnosisSuggestedItem): ServiceOrderItemCreate {
  return {
    kind: item.kind,
    serviceTypeId: item.serviceTypeId,
    partId: item.partId,
    description: item.description,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  };
}

/** What the assistant proposed, as the person is editing it before accepting. */
export interface DiagnosisProposal {
  suggestion: DiagnosisSuggestion;
  diagnosis: string;
  includeFindings: boolean;
  items: DiagnosisSuggestedItem[];
  /** Positions of the checked items. */
  selected: number[];
}

interface DiagnosisChoice {
  /** The proposed text, as the person left it in the preview. */
  diagnosis: string;
  findings: DiagnosisSuggestion['findings'];
  includeFindings: boolean;
  items: readonly DiagnosisSuggestedItem[];
  /** Positions of the checked items. */
  selected: readonly number[];
}

/** What accepting the preview does: the text to save and the items to add. */
export function buildDiagnosisApplication({
  diagnosis,
  findings,
  includeFindings,
  items,
  selected,
}: DiagnosisChoice) {
  const text = formatDiagnosisWithFindings(diagnosis, includeFindings ? findings : []);
  return {
    diagnosis: text,
    isTooLong: text.length > MAX_DIAGNOSIS_LENGTH,
    items: items.filter((_item, index) => selected.includes(index)).map(toSuggestedItemCreate),
  };
}
