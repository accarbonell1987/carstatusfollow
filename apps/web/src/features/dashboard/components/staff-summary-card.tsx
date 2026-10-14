import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';

import { roleLabels } from '../dashboard.constants';

import type { StaffProfile } from '@/types/entities';

interface StaffSummaryCardProps {
  profile: StaffProfile;
}

export function StaffSummaryCard({ profile }: StaffSummaryCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{profile.shop.name}</CardDescription>
        <CardTitle>Hola, {profile.user.name}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Rol</span>
          <Badge variant="secondary">{roleLabels[profile.role]}</Badge>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Email</span>
          <span>{profile.user.email}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Moneda</span>
          <span>{profile.shop.currency}</span>
        </div>
      </CardContent>
    </Card>
  );
}
