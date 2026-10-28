import type { LucideIcon } from 'lucide-react';

interface SettingsPageHeaderProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

/** The title of each of the shop's settings pages: its menu icon, name and what it holds. */
export function SettingsPageHeader({ icon: Icon, title, description }: SettingsPageHeaderProps) {
  return (
    <div className="mb-8 flex items-center gap-3">
      <Icon className="text-primary size-8 shrink-0" aria-hidden="true" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
    </div>
  );
}
