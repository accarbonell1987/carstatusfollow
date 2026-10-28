'use client';

import {
  Card,
  CardHeader,
  cn,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@core/ui';
import { ChevronDownIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

export interface CollapsibleCardProps {
  title: string;
  description?: ReactNode;
  /** One line shown under the title while the card is folded, in place of its description. */
  summary?: string | null | undefined;
  /** Next to the title, outside the toggle: a period picker, a badge. */
  actions?: ReactNode;
  defaultOpen?: boolean;
  id?: string | undefined;
  className?: string | undefined;
  /** The card's body, usually a `CardContent`. */
  children: ReactNode;
}

/**
 * A card whose header folds it, so a long settings screen can be read section by section. The
 * whole title is the toggle; actions beside it stay usable either way.
 */
export function CollapsibleCard({
  title,
  description,
  summary,
  actions,
  defaultOpen = true,
  id,
  className,
  children,
}: CollapsibleCardProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const subtitle = isOpen ? description : (summary ?? description);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} asChild>
      <Card id={id} className={className}>
        <CardHeader className="flex flex-row flex-wrap items-start space-y-0 gap-x-4 gap-y-2">
          <CollapsibleTrigger className="focus-visible:ring-ring -m-1 flex min-w-0 flex-1 basis-64 items-start gap-3 rounded-md p-1 text-left focus-visible:ring-2 focus-visible:outline-none">
            <ChevronDownIcon
              aria-hidden="true"
              className={cn(
                'text-muted-foreground mt-0.5 size-4 shrink-0 transition-transform',
                !isOpen && '-rotate-90'
              )}
            />
            <span className="flex min-w-0 flex-col gap-1.5">
              <span className="leading-none font-semibold tracking-tight">{title}</span>
              {subtitle ? <span className="text-muted-foreground text-sm">{subtitle}</span> : null}
            </span>
          </CollapsibleTrigger>
          {actions}
        </CardHeader>
        <CollapsibleContent>{children}</CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
