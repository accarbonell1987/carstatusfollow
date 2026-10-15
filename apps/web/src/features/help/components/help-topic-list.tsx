import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@core/ui';
import Link from 'next/link';

import type { HelpSearchResult } from '../help.types';

import { routes } from '@/shared';

interface HelpTopicListProps {
  results: HelpSearchResult[];
  isSearching: boolean;
}

/** The help index: one card per topic, with the matching sections while searching. */
export function HelpTopicList({ results, isSearching }: HelpTopicListProps) {
  if (isSearching && results.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No encontramos nada con esas palabras</EmptyTitle>
          <EmptyDescription>
            Probá con otra palabra, por ejemplo &quot;patente&quot;, &quot;contraseña&quot; o
            &quot;turno&quot;.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {results.map(({ topic, sections }) => {
        const Icon = topic.icon;
        return (
          <li key={topic.slug}>
            <Card className="h-full">
              <CardHeader>
                <Link
                  href={routes.helpTopic(topic.slug)}
                  className="flex items-start gap-3 hover:underline"
                >
                  <Icon className="text-primary mt-0.5 h-5 w-5 shrink-0" />
                  <CardTitle className="text-base">{topic.title}</CardTitle>
                </Link>
                <CardDescription>{topic.summary}</CardDescription>
                {sections.length > 0 ? (
                  <ul className="mt-2 flex flex-col gap-1 text-sm">
                    {sections.map((section) => (
                      <li key={section.id}>
                        <Link
                          href={`${routes.helpTopic(topic.slug)}#${section.id}`}
                          className="text-primary hover:underline"
                        >
                          {section.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </CardHeader>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
