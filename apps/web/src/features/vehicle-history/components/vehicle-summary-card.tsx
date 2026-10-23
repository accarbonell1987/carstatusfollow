'use client';

import {
  Alert,
  AlertDescription,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Spinner,
} from '@core/ui';
import { SparklesIcon, SquareIcon, TriangleAlertIcon, Volume2Icon } from 'lucide-react';
import Link from 'next/link';

import { routes } from '@/shared';
import type { VehicleSummary } from '@/types/entities';

interface VehicleSummaryCardProps {
  /** Null while it loads. */
  isConfigured: boolean | null;
  /** The owner loads the key; anyone else is told to ask them. */
  canConfigure: boolean;
  summary: VehicleSummary | null;
  isSummarizing: boolean;
  isLoadingAudio: boolean;
  isListening: boolean;
  canListen: boolean;
  onSummarize: () => void;
  onListen: () => void;
  onStop: () => void;
}

const writtenAtFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' });

/** "Lo que hay que saber de este auto", from the shop's assistant, to read or to listen to. */
export function VehicleSummaryCard({
  isConfigured,
  canConfigure,
  summary,
  isSummarizing,
  isLoadingAudio,
  isListening,
  canListen,
  onSummarize,
  onListen,
  onStop,
}: VehicleSummaryCardProps) {
  const needsSummary = !summary?.isCurrent;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Resumen del asistente</CardTitle>
          <CardDescription>
            {summary
              ? summary.isCurrent
                ? `Escrito el ${writtenAtFormat.format(new Date(summary.createdAt))}.`
                : 'Hubo cambios en el historial desde este resumen.'
              : 'Lo que hay que saber de este vehículo, en pocas líneas.'}
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          {summary && canListen ? (
            <Button
              variant="outline"
              size="sm"
              disabled={isLoadingAudio || isSummarizing}
              onClick={isListening ? onStop : onListen}
            >
              {isLoadingAudio ? <Spinner /> : isListening ? <SquareIcon /> : <Volume2Icon />}
              {isListening ? 'Detener' : 'Escuchar'}
            </Button>
          ) : null}
          {needsSummary && isConfigured ? (
            <Button size="sm" disabled={isSummarizing} onClick={onSummarize}>
              {isSummarizing ? <Spinner /> : <SparklesIcon />}
              {isSummarizing ? 'Resumiendo…' : summary ? 'Actualizar' : 'Resumir'}
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {isConfigured === false ? (
          <p className="text-muted-foreground">
            {canConfigure ? (
              <>
                Para usarlo, cargá la clave de Claude del taller en{' '}
                <Link href={routes.shopSettingsSection('assistant')} className="underline">
                  Taller → Asistente
                </Link>
                .
              </>
            ) : (
              'Todavía no está prendido: el dueño tiene que cargar la clave de Claude en Taller → Asistente.'
            )}
          </p>
        ) : null}
        {summary ? <p className="leading-relaxed">{summary.text}</p> : null}
        {summary?.alerts.length ? (
          <Alert>
            <TriangleAlertIcon />
            <AlertDescription>
              <ul className="flex list-disc flex-col gap-1 pl-4">
                {summary.alerts.map((alert) => (
                  <li key={alert}>{alert}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  );
}
