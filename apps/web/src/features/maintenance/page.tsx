'use client';

import { Alert, AlertDescription, Badge, Button, Tabs, TabsList, TabsTrigger } from '@core/ui';
import { CalendarClockIcon } from 'lucide-react';
import { useState } from 'react';

import { DismissDueDialog, DueTable, MaintenanceViewSwitch, SnoozeDateDialog } from './components';
import { useMaintenanceDue } from './hooks';
import { dueViews } from './maintenance.constants';
import { localToday, type MaintenanceDue, type MaintenanceDueView } from './maintenance.types';

import { usePermissions } from '@/hooks/use-permissions';
import { useStaffSession } from '@/hooks/use-staff-session';
import { Pagination } from '@/shared/components';

/** Who to call: services overdue or about to be, most urgent first. */
export function MaintenancePage() {
  const due = useMaintenanceDue();
  const { canWriteRecords } = usePermissions();
  const { profile } = useStaffSession();
  // One "today" per visit, so the quick snooze picks agree with each other.
  const [today] = useState(() => localToday(new Date()));
  const [pickingDateFor, setPickingDateFor] = useState<MaintenanceDue | null>(null);
  const [dismissing, setDismissing] = useState<MaintenanceDue | null>(null);
  const activeView = dueViews.find((option) => option.view === due.view) ?? dueViews[0];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CalendarClockIcon className="text-primary h-8 w-8" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Mantenimiento</h1>
            <p className="text-muted-foreground text-sm">
              Qué vehículos tienen el service vencido o cerca, para llamar al cliente.
            </p>
          </div>
        </div>
        <MaintenanceViewSwitch active="reminders" />
      </div>

      {due.loadError ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription className="flex items-center justify-between gap-4">
            {due.loadError}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void due.reload();
              }}
            >
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Tabs
          value={due.view}
          onValueChange={(value) => {
            due.changeView(value as MaintenanceDueView);
          }}
        >
          <TabsList>
            {dueViews.map((option) => (
              <TabsTrigger key={option.view} value={option.view}>
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Badge variant="secondary">
          {due.total} {due.total === 1 ? 'recordatorio' : 'recordatorios'}
        </Badge>
      </div>

      <div className="rounded-lg border">
        <DueTable
          items={due.items}
          shopName={profile.shop.name}
          today={today}
          isLoading={due.isLoading}
          emptyMessage={activeView?.emptyMessage ?? ''}
          busyId={due.busyId}
          canFollowUp={canWriteRecords}
          onSnooze={(item, until) => {
            void due.snooze(item, until);
          }}
          onPickDate={setPickingDateFor}
          onWake={(item) => {
            void due.wake(item);
          }}
          onDismiss={setDismissing}
        />
      </div>

      <Pagination
        page={due.page}
        totalPages={due.totalPages}
        onPrevious={due.previousPage}
        onNext={due.nextPage}
      />

      <SnoozeDateDialog
        due={pickingDateFor}
        today={today}
        onConfirm={(until) => {
          if (pickingDateFor) {
            void due.snooze(pickingDateFor, until);
          }
          setPickingDateFor(null);
        }}
        onClose={() => {
          setPickingDateFor(null);
        }}
      />

      <DismissDueDialog
        due={dismissing}
        isBusy={dismissing !== null && due.busyId === dismissing.id}
        onConfirm={() => {
          if (dismissing) {
            void due.dismiss(dismissing).then(() => {
              setDismissing(null);
            });
          }
        }}
        onClose={() => {
          setDismissing(null);
        }}
      />
    </div>
  );
}
