'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { ArrowLeftIcon, FileDownIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import {
  SuppliesCard,
  TimelineEventCard,
  TimelineFilters,
  TimelineTotalsCard,
  UpcomingCard,
  VehicleQuestionsCard,
  VehicleSummaryCard,
} from './components';
import {
  MAX_QUESTION_LENGTH,
  useVehicleQuestions,
  useVehicleSummary,
  useVehicleTimeline,
} from './hooks';
import { toTimelineEvents, type TimelineKind, type TimelinePeriod } from './vehicle-history.types';

import { useHistoryDownload } from '@/hooks/use-history-download';
import { usePermissions } from '@/hooks/use-permissions';
import { useStaffSession } from '@/hooks/use-staff-session';
import { routes, usageUnitShortLabels } from '@/shared';

const numberFormat = new Intl.NumberFormat('es-AR');

/** Everything that happened to one vehicle in the shop, with what it cost and what it used. */
export function VehicleTimelinePage() {
  const { id } = useParams<{ id: string }>();
  const { vehicle, timeline, loadError } = useVehicleTimeline(id);
  const { profile } = useStaffSession();
  const currency = profile.shop.currency;
  const pdf = useHistoryDownload();
  const assistantSummary = useVehicleSummary(id);
  const questions = useVehicleQuestions(id);
  const { canConfigureShop } = usePermissions();
  const [kind, setKind] = useState<TimelineKind>('all');
  const [period, setPeriod] = useState<TimelinePeriod>('all');

  const backLink = (
    <Button variant="ghost" size="sm" asChild className="self-start">
      <Link href={routes.history}>
        <ArrowLeftIcon />
        Historial
      </Link>
    </Button>
  );

  if (loadError) {
    return (
      <div className="container mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8">
        {backLink}
        <Alert variant="destructive">
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!vehicle || !timeline) {
    return null;
  }

  const events = toTimelineEvents(timeline, kind, period, new Date());

  return (
    <div className="container mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      {backLink}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {vehicle.make} {vehicle.model}
            {vehicle.year === null ? '' : ` ${String(vehicle.year)}`}
          </h1>
          <p className="text-muted-foreground text-sm">
            {[
              vehicle.plate,
              vehicle.customer.name,
              `${numberFormat.format(vehicle.currentOdometer)} ${usageUnitShortLabels[vehicle.usageUnit]}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={routes.vehicle(vehicle.id)}>Ficha del vehículo</Link>
          </Button>
          <Button
            variant="outline"
            disabled={pdf.downloadingId === vehicle.id}
            onClick={() => {
              void pdf.download(vehicle);
            }}
          >
            <FileDownIcon />
            Descargar PDF
          </Button>
        </div>
      </div>

      {assistantSummary.isLoaded ? (
        <VehicleSummaryCard
          isConfigured={assistantSummary.isConfigured}
          canConfigure={canConfigureShop}
          summary={assistantSummary.summary}
          isSummarizing={assistantSummary.isSummarizing}
          isLoadingAudio={assistantSummary.isLoadingAudio}
          isListening={assistantSummary.isListening}
          canListen={assistantSummary.canListen}
          onSummarize={() => {
            void assistantSummary.summarize();
          }}
          onListen={assistantSummary.listen}
          onStop={assistantSummary.stop}
        />
      ) : null}
      {assistantSummary.isConfigured && timeline.orders.length > 0 ? (
        <VehicleQuestionsCard
          question={questions.question}
          maxLength={MAX_QUESTION_LENGTH}
          answers={questions.answers}
          isAsking={questions.isAsking}
          dictation={questions.dictation}
          onQuestionChange={questions.setQuestion}
          onAsk={() => {
            void questions.ask();
          }}
        />
      ) : null}
      <TimelineTotalsCard totals={timeline.totals} currency={currency} />
      {timeline.upcoming ? <UpcomingCard dues={timeline.upcoming} /> : null}
      <SuppliesCard supplies={timeline.supplies} currency={currency} />

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Línea de tiempo</h2>
          <TimelineFilters
            kind={kind}
            period={period}
            hasRepairs={timeline.repairs !== null}
            onKindChange={setKind}
            onPeriodChange={setPeriod}
          />
        </div>
        {events.length === 0 ? (
          <p className="text-muted-foreground text-sm">No hay nada en ese período.</p>
        ) : (
          events.map((event) => (
            <TimelineEventCard
              key={event.kind === 'order' ? event.order.id : event.repair.id}
              event={event}
              currency={currency}
            />
          ))
        )}
      </section>
    </div>
  );
}
