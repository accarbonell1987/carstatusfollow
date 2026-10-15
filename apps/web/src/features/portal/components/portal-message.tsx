import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';
import type { LucideIcon } from 'lucide-react';

interface PortalMessageProps {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: React.ReactNode;
}

/** A single centered card: a screen with one thing to say and maybe one thing to do. */
export function PortalMessage({ icon: Icon, title, description, children }: PortalMessageProps) {
  return (
    <Card className="mx-auto mt-8 w-full max-w-md">
      <CardHeader>
        <div className="bg-primary/10 mb-2 w-fit rounded-full p-3">
          <Icon className="text-primary h-6 w-6" />
        </div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {children ? <CardContent>{children}</CardContent> : null}
    </Card>
  );
}
