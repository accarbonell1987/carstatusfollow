import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';
import type { LucideIcon } from 'lucide-react';

import type { IllustrationName } from '@/shared';
import { Scene } from '@/shared/components';

interface PortalMessageProps {
  icon: LucideIcon;
  /** A drawing in place of the icon, for the good news screens; errors keep the icon. */
  illustration?: IllustrationName | undefined;
  title: string;
  description: string;
  children?: React.ReactNode;
}

/** A single centered card: a screen with one thing to say and maybe one thing to do. */
export function PortalMessage({
  icon: Icon,
  illustration,
  title,
  description,
  children,
}: PortalMessageProps) {
  return (
    <Card className="mx-auto mt-8 w-full max-w-md">
      <CardHeader>
        {illustration ? (
          <Scene illustration={illustration} className="mb-2 h-24 w-32" />
        ) : (
          <div className="bg-primary/10 mb-2 w-fit rounded-full p-3">
            <Icon className="text-primary h-6 w-6" />
          </div>
        )}
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {children ? <CardContent>{children}</CardContent> : null}
    </Card>
  );
}
