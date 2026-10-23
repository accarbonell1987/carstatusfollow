'use client';

import { Alert, AlertDescription, Button, Sheet, SheetContent, SheetTitle } from '@core/ui';
import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import {
  HistorySummaryCard,
  HistoryToolbar,
  HistoryVehicleHeader,
  KmRulerCard,
  SuppliesCard,
  UpcomingCard,
  VehicleQuestionsCard,
  VehicleSummaryCard,
  VisitDetailCard,
  VisitTree,
} from './components';
import {
  buildKmRuler,
  describeVisitTitle,
  groupVisits,
  summarizeVisits,
  toHistoryVisits,
} from './history-tree';
import {
  MAX_QUESTION_LENGTH,
  useVehicleQuestions,
  useVehicleSummary,
  useVehicleTimeline,
} from './hooks';
import type { HistorySort, TimelineKind, TimelinePeriod } from './vehicle-history.types';

import { useHistoryDownload } from '@/hooks/use-history-download';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useStickerDownload } from '@/hooks/use-sticker-download';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { routes, useMediaQuery } from '@/shared';

const numberFormat = new Intl.NumberFormat('es-AR');

/**
 * Everything that happened to one vehicle in the shop: a tree of visits that groups by date,
 * km or kind, a km ruler, and a side panel that sums up what is filtered or shows the picked
 * visit. On a phone the visit opens full screen.
 */
export function VehicleTimelinePage() {
  const { id } = useParams<{ id: string }>();
  const { vehicle, timeline, loadError } = useVehicleTimeline(id);
  const { profile } = useStaffSession();
  const currency = profile.shop.currency;
  const pdf = useHistoryDownload();
  const sticker = useStickerDownload();
  const covers = useVehicleCovers([id]);
  const assistantSummary = useVehicleSummary(id);
  const questions = useVehicleQuestions(id);
  const { canConfigureShop, canWriteRecords } = usePermissions();
  const { hasPortal } = usePlan();
  const isWide = useMediaQuery('(min-width: 1024px)');
  const [kind, setKind] = useState<TimelineKind>('all');
  const [period, setPeriod] = useState<TimelinePeriod>('all');
  const [sort, setSort] = useState<HistorySort>('date');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [now] = useState(() => new Date());

  const backLink = (
    <Button variant="ghost" size="sm" asChild className="self-start">
      <Link href={routes.history}>
        <ArrowLeftIcon />
        Historial · buscar otro vehículo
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

  const everything = toHistoryVisits(timeline, 'all', 'all', now);
  const visits = toHistoryVisits(timeline, kind, period, now);
  const selected = visits.find((visit) => visit.key === selectedKey) ?? null;
  const ruler = buildKmRuler(visits, timeline.upcoming);
  const firstKm = everything.reduce<number | null>(
    (lowest, visit) =>
      visit.km === null ? lowest : lowest === null ? visit.km : Math.min(lowest, visit.km),
    null
  );
  const firstVisitAt = everything.at(-1)?.at ?? null;

  const select = (key: string) => {
    setSelectedKey((current) => (current === key ? null : key));
  };
  const describeMark = (key: string) => {
    const visit = visits.find((each) => each.key === key);
    return visit
      ? `${describeVisitTitle(visit)}${visit.km === null ? '' : ` · ${numberFormat.format(visit.km)} km`}`
      : '';
  };

  const detail = selected ? (
    <VisitDetailCard
      visit={selected}
      currency={currency}
      onClose={() => {
        setSelectedKey(null);
      }}
    />
  ) : null;

  const summaryPanel = (
    <>
      <HistorySummaryCard kind={kind} summary={summarizeVisits(visits)} currency={currency} />
      {timeline.upcoming ? <UpcomingCard dues={timeline.upcoming} /> : null}
      <SuppliesCard supplies={timeline.supplies} currency={currency} />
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
    </>
  );

  return (
    <div className="container mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8">
      {backLink}
      <HistoryVehicleHeader
        vehicle={vehicle}
        coverUrl={covers[vehicle.id]}
        visitCount={everything.length}
        firstVisitAt={firstVisitAt}
        firstKm={firstKm}
        isDownloadingPdf={pdf.downloadingId === vehicle.id}
        isDownloadingSticker={sticker.downloadingId === vehicle.id}
        onDownloadPdf={() => {
          void pdf.download(vehicle);
        }}
        onDownloadSticker={
          hasPortal
            ? () => {
                void sticker.download(vehicle);
              }
            : undefined
        }
        canStartReception={canWriteRecords}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-4">
          <HistoryToolbar
            kind={kind}
            period={period}
            sort={sort}
            hasRepairs={timeline.repairs !== null}
            onKindChange={setKind}
            onPeriodChange={setPeriod}
            onSortChange={setSort}
          />
          {ruler ? (
            <KmRulerCard
              ruler={ruler}
              selectedKey={selected?.key ?? null}
              describe={describeMark}
              onSelect={select}
            />
          ) : null}
          {visits.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {everything.length === 0
                ? 'Este vehículo todavía no tiene visitas.'
                : 'No hay nada con esos filtros.'}
            </p>
          ) : (
            <VisitTree
              groups={groupVisits(visits, sort)}
              selectedKey={selected?.key ?? null}
              currency={currency}
              onSelect={(visit) => {
                select(visit.key);
              }}
            />
          )}
          {isWide ? null : <div className="flex flex-col gap-4">{summaryPanel}</div>}
        </div>
        {isWide ? (
          // Only the detail sticks: the summary is taller than the screen.
          <aside className={detail ? 'sticky top-4 flex flex-col gap-4' : 'flex flex-col gap-4'}>
            {detail ?? summaryPanel}
          </aside>
        ) : null}
      </div>

      <Sheet
        open={!isWide && detail !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setSelectedKey(null);
          }
        }}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto p-0 sm:max-w-md [&>button]:hidden"
        >
          <SheetTitle className="sr-only">
            {selected ? describeVisitTitle(selected) : 'Visita'}
          </SheetTitle>
          {detail}
        </SheetContent>
      </Sheet>
    </div>
  );
}
