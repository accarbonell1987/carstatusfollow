import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@core/ui';
import { LogOutIcon } from 'lucide-react';

import { roleLabels } from '../dashboard.constants';

import type { StaffProfile } from '@/types/entities';

interface StaffSummaryCardProps {
  profile: StaffProfile;
  onSignOut: () => void;
  isSigningOut: boolean;
}

export function StaffSummaryCard({ profile, onSignOut, isSigningOut }: StaffSummaryCardProps) {
  return (
    <Card className="w-full max-w-md">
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
      <CardFooter>
        <Button variant="outline" onClick={onSignOut} disabled={isSigningOut}>
          <LogOutIcon />
          Cerrar sesión
        </Button>
      </CardFooter>
    </Card>
  );
}
