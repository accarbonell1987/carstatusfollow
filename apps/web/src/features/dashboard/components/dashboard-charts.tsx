'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@core/ui';
import type { ChartConfig } from '@core/ui';
import React from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { formatDayLabel, formatWeekLabel } from './dashboard-display';

import { formatMoney } from '@/shared';
import { StatusBadge } from '@/shared/components';
import { dueStatusTones } from '@/shared/status-tones';
import type { DashboardStats, DashboardSummary } from '@/types/dashboard';

interface DashboardChartsProps {
  stats: DashboardStats;
  counts: DashboardSummary['counts'];
  currency: string;
}

// Series colours come from the theme: statuses keep the badge colours, plain series use the chart ramp.
const weeksConfig = {
  opened: { label: 'Abiertas', color: 'hsl(var(--chart-2))' },
  delivered: { label: 'Entregadas', color: 'hsl(var(--chart-1))' },
} satisfies ChartConfig;
const revenueConfig = {
  revenue: { label: 'Facturado', color: 'hsl(var(--primary))' },
} satisfies ChartConfig;
const workloadConfig = {
  inProgress: { label: 'En trabajo', color: 'hsl(var(--primary))' },
  waitingParts: { label: 'Esperando repuestos', color: 'hsl(var(--warning))' },
} satisfies ChartConfig;
const agendaConfig = {
  morning: { label: 'Mañana', color: 'hsl(var(--chart-2))' },
  afternoon: { label: 'Tarde', color: 'hsl(var(--chart-4))' },
} satisfies ChartConfig;
const pipelineRows = [
  { key: 'received', label: 'Recibidas', bar: 'bg-muted-foreground' },
  { key: 'inProgress', label: 'En trabajo', bar: 'bg-primary' },
  { key: 'waitingParts', label: 'Esperando repuestos', bar: 'bg-warning' },
  { key: 'finished', label: 'Listas para entregar', bar: 'bg-success' },
] as const;
const mixConfig = {
  labor: { label: 'Mano de obra', color: 'hsl(var(--chart-1))' },
  parts: { label: 'Repuestos', color: 'hsl(var(--chart-2))' },
} satisfies ChartConfig;

const bucketLabels: Record<DashboardStats['workload'][number]['bucket'], string> = {
  '0-2': '0 a 2 días',
  '3-7': '3 a 7 días',
  '8-14': '8 a 14 días',
  '15+': 'Más de 14 días',
};

const axis = { tickLine: false, axisLine: false, tickMargin: 8 } as const;
const bar = { radius: [4, 4, 0, 0] as [number, number, number, number], maxBarSize: 40 };

/** One stacked bar with a legend: the whole, split by what each part is. */
function StackedShare({
  config,
  row,
  format,
}: {
  config: ChartConfig;
  row: Record<string, number>;
  format: (value: number) => string;
}) {
  const total = Object.values(row).reduce((sum, value) => sum + value, 0);
  return (
    <ChartContainer config={config} className="aspect-auto h-24 w-full">
      <BarChart
        data={[{ name: 'share', ...row }]}
        layout="vertical"
        barSize={28}
        margin={{ left: 0, right: 0, top: 0, bottom: 0 }}
      >
        <XAxis type="number" hide domain={[0, Math.max(total, 1)]} />
        <YAxis type="category" dataKey="name" hide />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideLabel
              formatter={(value, name) => (
                <span className="flex w-full justify-between gap-4">
                  <span className="text-muted-foreground">{config[name]?.label}</span>
                  <span className="font-medium tabular-nums">
                    {format(Number(value))}
                    {total > 0 ? ` · ${String(Math.round((Number(value) / total) * 100))}%` : ''}
                  </span>
                </span>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        {Object.keys(config).map((key) => (
          <Bar key={key} dataKey={key} stackId="share" fill={`var(--color-${key})`} />
        ))}
      </BarChart>
    </ChartContainer>
  );
}

/** Props-only charts; which blocks exist is the API's call, by role. */
export function DashboardCharts({ stats, counts, currency }: DashboardChartsProps) {
  const weeks = stats.weeks.map((week) => ({ ...week, label: formatWeekLabel(week.weekStart) }));
  const hasRevenue = stats.weeks.some((week) => week.revenue !== null);
  const pipeline = {
    received: counts.openOrders - counts.inProgressOrders - counts.waitingPartsOrders,
    inProgress: counts.inProgressOrders,
    waitingParts: counts.waitingPartsOrders,
    finished: counts.readyForDeliveryOrders,
  };
  const money = (value: number) => formatMoney(value, currency);

  const pipelineMax = Math.max(1, ...Object.values(pipeline));

  return (
    <section aria-label="Estadísticas" className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Estado de las órdenes</CardTitle>
            <CardDescription>Abiertas ahora, por estado</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-4">
              {pipelineRows.map((row) => (
                <li key={row.key} className="grid grid-cols-[9rem_1fr_2rem] items-center gap-3">
                  <span className="text-sm">{row.label}</span>
                  <span className="bg-muted h-2 overflow-hidden rounded-full">
                    <span
                      className={`block h-full rounded-full ${row.bar}`}
                      style={{ width: `${String((pipeline[row.key] / pipelineMax) * 100)}%` }}
                    />
                  </span>
                  <span className="text-right font-semibold tabular-nums">{pipeline[row.key]}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Carga de trabajo</CardTitle>
            <CardDescription>Órdenes en curso, por días en el taller</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={workloadConfig} className="aspect-auto h-48 w-full">
              <BarChart
                data={stats.workload.map((row) => ({ ...row, label: bucketLabels[row.bucket] }))}
              >
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" {...axis} />
                <YAxis allowDecimals={false} width={28} {...axis} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="inProgress" fill="var(--color-inProgress)" {...bar} />
                <Bar dataKey="waitingParts" fill="var(--color-waitingParts)" {...bar} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <Tabs defaultValue="weeks">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
            <div className="flex flex-col gap-1.5">
              <CardTitle>Cómo viene el taller</CardTitle>
              <CardDescription>
                Las últimas ocho semanas y los turnos de los próximos siete días.
              </CardDescription>
            </div>
            <TabsList className="h-auto flex-wrap justify-start">
              <TabsTrigger value="weeks">Órdenes por semana</TabsTrigger>
              {hasRevenue ? (
                <TabsTrigger value="revenue">Facturación por semana</TabsTrigger>
              ) : null}
              {stats.mix ? <TabsTrigger value="mix">Mano de obra y repuestos</TabsTrigger> : null}
              {stats.agenda ? <TabsTrigger value="agenda">Turnos de la semana</TabsTrigger> : null}
            </TabsList>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <TabsContent value="weeks">
              <ChartContainer config={weeksConfig} className="aspect-auto h-56 w-full">
                <BarChart data={weeks}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" {...axis} />
                  <YAxis allowDecimals={false} width={28} {...axis} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="opened" fill="var(--color-opened)" {...bar} />
                  <Bar dataKey="delivered" fill="var(--color-delivered)" {...bar} />
                </BarChart>
              </ChartContainer>
            </TabsContent>
            {hasRevenue ? (
              <TabsContent value="revenue">
                <ChartContainer config={revenueConfig} className="aspect-auto h-56 w-full">
                  <BarChart data={weeks}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" {...axis} />
                    <YAxis width={84} tickFormatter={(value: number) => money(value)} {...axis} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value) => money(Number(value))}
                          hideLabel
                        />
                      }
                    />
                    <Bar dataKey="revenue" fill="var(--color-revenue)" {...bar} />
                  </BarChart>
                </ChartContainer>
              </TabsContent>
            ) : null}
            {stats.mix ? (
              <TabsContent value="mix">
                {stats.mix.labor + stats.mix.parts === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    Todavía no hay órdenes entregadas.
                  </p>
                ) : (
                  <StackedShare config={mixConfig} row={stats.mix} format={money} />
                )}
              </TabsContent>
            ) : null}
            {stats.agenda ? (
              <TabsContent value="agenda">
                <ChartContainer config={agendaConfig} className="aspect-auto h-56 w-full">
                  <BarChart
                    data={stats.agenda.map((day) => ({ ...day, label: formatDayLabel(day.date) }))}
                  >
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" {...axis} />
                    <YAxis allowDecimals={false} width={28} {...axis} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar dataKey="morning" stackId="day" fill="var(--color-morning)" />
                    <Bar dataKey="afternoon" stackId="day" fill="var(--color-afternoon)" {...bar} />
                  </BarChart>
                </ChartContainer>
              </TabsContent>
            ) : null}
          </CardContent>
        </Tabs>
      </Card>

      {stats.maintenance ? (
        <Card>
          <CardHeader>
            <CardTitle>Mantenimientos</CardTitle>
            <CardDescription>Avisos de próximo service, sin los pospuestos</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-3">
            {(
              [
                ['overdue', 'Vencidos'],
                ['due', 'Por vencer'],
                ['upcoming', 'Próximos'],
              ] as const
            ).map(([status, label]) => (
              <div key={status} className="rounded-lg border p-3">
                <span className="text-3xl font-semibold tabular-nums">
                  {stats.maintenance?.[status]}
                </span>
                <div className="mt-2">
                  <StatusBadge tone={dueStatusTones[status]}>{label}</StatusBadge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}
