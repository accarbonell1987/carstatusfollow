'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { ExternalLinkIcon, UsersRoundIcon } from 'lucide-react';

import { TeamTable } from './components';
import { useTeam } from './hooks';

import { HUB_ORIGIN } from '@/lib/api';

/**
 * Who works in the shop and with which CarStatus role. People are invited and removed in
 * Corehub; this screen only picks Dueño or Asesor for each.
 */
export function TeamPage() {
  const { members, loadError, savingId, reload, setRole } = useTeam();

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <UsersRoundIcon className="text-primary h-8 w-8" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Equipo</h1>
            <p className="text-muted-foreground text-sm">
              El rol de cada persona en CarStatus. Para sumar o quitar gente, usá Corehub.
            </p>
          </div>
        </div>
        <Button asChild variant="outline">
          <a href={`${HUB_ORIGIN}/settings/team`} target="_top">
            <ExternalLinkIcon />
            Invitar en Corehub
          </a>
        </Button>
      </div>

      {loadError ? (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription className="flex flex-wrap items-center gap-2">
            {loadError}
            <Button
              variant="link"
              className="h-auto p-0"
              onClick={() => {
                void reload();
              }}
            >
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {loadError && !members ? null : (
        <TeamTable
          members={members ?? []}
          isLoading={!members}
          savingId={savingId}
          onRoleChange={(member, role) => {
            void setRole(member, role);
          }}
        />
      )}
    </div>
  );
}
