'use client';

import { useNomenclatorText } from '@/hooks/use-nomenclator-text';
import type { NomenclatorCodes, NomenclatorGroupCode } from '@/shared';

/** A state's short text from the nomenclators, for a status badge. */
export function NomenclatorText<Group extends NomenclatorGroupCode>({
  group,
  code,
}: {
  group: Group;
  code: NomenclatorCodes[Group];
}) {
  return <>{useNomenclatorText(group, code)}</>;
}
