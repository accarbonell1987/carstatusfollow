'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { HelpTopicContents, HelpTopicPager } from './components';
import { helpTopics } from './content';
import { findHelpTopic } from './help.types';

import { routes } from '@/shared';
import { HelpArticle } from '@/shared/components';

/** One help topic: its sections, a jump list and the way to the previous and next topics. */
export function HelpTopicPage() {
  const { slug } = useParams<{ slug: string }>();
  const topic = findHelpTopic(helpTopics, slug);

  const backLink = (
    <Button variant="ghost" size="sm" asChild className="self-start">
      <Link href={routes.help}>
        <ArrowLeftIcon />
        Ayuda
      </Link>
    </Button>
  );

  if (!topic) {
    return (
      <div className="container mx-auto flex max-w-4xl flex-col gap-4 px-4 py-8">
        {backLink}
        <Alert>
          <AlertDescription>Esta página de ayuda no existe. Volvé al índice.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const index = helpTopics.indexOf(topic);
  const Icon = topic.icon;

  return (
    <div className="container mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      {backLink}
      <div className="flex items-center gap-3">
        <Icon className="text-primary h-8 w-8 shrink-0" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{topic.title}</h1>
          <p className="text-muted-foreground text-sm">{topic.summary}</p>
        </div>
      </div>
      <HelpTopicContents topic={topic} />
      <HelpArticle sections={topic.sections} />
      <HelpTopicPager
        previous={helpTopics[index - 1] ?? null}
        next={helpTopics[index + 1] ?? null}
      />
    </div>
  );
}
