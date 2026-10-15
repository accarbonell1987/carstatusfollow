import Link from 'next/link';

import type { HelpTopic } from '../help.types';

interface HelpTopicContentsProps {
  topic: HelpTopic;
}

/** "En esta página": the topic's sections, each a jump to its card. */
export function HelpTopicContents({ topic }: HelpTopicContentsProps) {
  return (
    <nav aria-label="En esta página" className="bg-background rounded-lg border p-4 text-sm">
      <p className="text-muted-foreground mb-2 font-medium">En esta página</p>
      <ol className="flex flex-col gap-1.5">
        {topic.sections.map((section) => (
          <li key={section.id}>
            <Link href={`#${section.id}`} className="text-primary hover:underline">
              {section.title}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
