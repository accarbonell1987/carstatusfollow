import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@core/ui';
import { ArrowRightIcon, LightbulbIcon, TriangleAlertIcon } from 'lucide-react';
import Link from 'next/link';

import { splitEmphasis, type HelpBlock, type HelpSection } from '@/shared/help';

interface HelpArticleProps {
  sections: HelpSection[];
}

/** Help sections as cards, each one reachable by its anchor. Pure: content in, JSX out. */
export function HelpArticle({ sections }: HelpArticleProps) {
  return (
    <div className="flex flex-col gap-4">
      {sections.map((section) => (
        <Card key={section.id} id={section.id} className="scroll-mt-6">
          <CardHeader className="flex flex-row flex-wrap items-center gap-2">
            <CardTitle className="text-lg">{section.title}</CardTitle>
            {section.audience ? <Badge variant="secondary">{section.audience}</Badge> : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm leading-relaxed">
            {section.blocks.map((block, index) => (
              <HelpBlockView key={index} block={block} />
            ))}
            {section.links && section.links.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {section.links.map((link) => (
                  <Button key={link.href} variant="outline" size="sm" asChild>
                    <Link href={link.href}>
                      {link.label}
                      <ArrowRightIcon />
                    </Link>
                  </Button>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function HelpBlockView({ block }: { block: HelpBlock }) {
  switch (block.kind) {
    case 'paragraph':
      return (
        <p>
          <EmphasizedText text={block.text} />
        </p>
      );
    case 'steps':
      return (
        <ol className="flex list-decimal flex-col gap-1.5 pl-5">
          {block.items.map((item) => (
            <li key={item}>
              <EmphasizedText text={item} />
            </li>
          ))}
        </ol>
      );
    case 'list':
      return (
        <ul className="flex list-disc flex-col gap-1.5 pl-5">
          {block.items.map((item) => (
            <li key={item}>
              <EmphasizedText text={item} />
            </li>
          ))}
        </ul>
      );
    case 'terms':
      return (
        <dl className="flex flex-col gap-2">
          {block.items.map((item) => (
            <div key={item.term}>
              <dt className="font-semibold">{item.term}</dt>
              <dd className="text-muted-foreground">
                <EmphasizedText text={item.description} />
              </dd>
            </div>
          ))}
        </dl>
      );
    case 'tip':
      return (
        <Alert>
          <LightbulbIcon />
          <AlertDescription>
            <span>
              <EmphasizedText text={block.text} />
            </span>
          </AlertDescription>
        </Alert>
      );
    case 'warning':
      return (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertDescription>
            <span>
              <EmphasizedText text={block.text} />
            </span>
          </AlertDescription>
        </Alert>
      );
  }
}

function EmphasizedText({ text }: { text: string }) {
  return (
    <>
      {splitEmphasis(text).map((part, index) =>
        part.isStrong ? (
          <strong key={index} className="text-foreground font-semibold">
            {part.text}
          </strong>
        ) : (
          <span key={index}>{part.text}</span>
        )
      )}
    </>
  );
}
