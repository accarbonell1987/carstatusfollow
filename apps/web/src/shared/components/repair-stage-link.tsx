import { HammerIcon } from 'lucide-react';
import Link from 'next/link';

import { routes, type RepairStageLink as StageLink } from '@/shared';

interface RepairStageLinkProps {
  link: StageLink;
  /** `banner` sits on top of the order page; `chip` fits inside a board card. */
  variant: 'banner' | 'chip';
}

/** Says which repair an order is a stage of, and takes you there. */
export function RepairStageLink({ link, variant }: RepairStageLinkProps) {
  const number = String(link.repairJobNumber).padStart(2, '0');

  if (variant === 'chip') {
    return (
      <Link
        href={routes.repairJob(link.repairJobId)}
        className="bg-primary/10 text-primary inline-flex max-w-full items-center gap-1 rounded-sm px-1.5 py-0.5 text-[0.7rem] font-semibold focus-visible:outline-2"
      >
        <HammerIcon className="h-3 w-3 shrink-0" />
        <span className="truncate">
          Rep. {number} · {link.position}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={routes.repairJob(link.repairJobId)}
      className="bg-primary/5 hover:bg-primary/10 flex items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-colors focus-visible:outline-2"
    >
      <HammerIcon className="text-primary h-4 w-4 shrink-0" />
      <span className="min-w-0">
        <span className="font-semibold">{link.position}</span> de la reparación {number} ·{' '}
        {link.repairJobTitle}
        <span className="text-muted-foreground block truncate text-xs">{link.stageTitle}</span>
      </span>
      <span className="text-primary ml-auto shrink-0 text-xs font-semibold">Ver reparación</span>
    </Link>
  );
}
