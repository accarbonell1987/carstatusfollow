import { Button } from '@core/ui';
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react';
import Link from 'next/link';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

interface HelpTopicPagerProps {
  previous: HelpTopic | null;
  next: HelpTopic | null;
}

/** Previous and next topic, so the help reads like a manual from start to end. */
export function HelpTopicPager({ previous, next }: HelpTopicPagerProps) {
  return (
    <div className="flex flex-wrap justify-between gap-2">
      {previous ? (
        <Button variant="outline" asChild>
          <Link href={routes.helpTopic(previous.slug)}>
            <ArrowLeftIcon />
            {previous.title}
          </Link>
        </Button>
      ) : (
        <span />
      )}
      {next ? (
        <Button variant="outline" asChild>
          <Link href={routes.helpTopic(next.slug)}>
            {next.title}
            <ArrowRightIcon />
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
