import { damageZoneLabels, fuelLevelLabels, getDamageNumber, warningLightLabels } from '@/shared';
import type { IntakeFormData } from '@/shared';

interface ReceptionSummaryProps {
  form: IntakeFormData;
}

/** How the vehicle came in, to read: the card's face once the order is past reception. */
export function ReceptionSummary({ form }: ReceptionSummaryProps) {
  const rows: { label: string; value: string | null }[] = [
    { label: 'Combustible', value: form.fuelLevel ? fuelLevelLabels[form.fuelLevel] : null },
    {
      label: 'Testigos encendidos',
      value:
        form.warningLights.length > 0
          ? form.warningLights.map((light) => warningLightLabels[light]).join(', ')
          : 'Ninguno',
    },
    { label: 'Lo que deja el cliente', value: form.belongings.trim() || null },
    { label: 'Observaciones', value: form.observations.trim() || null },
    { label: 'Notas anteriores', value: form.priorDamage.trim() || null },
  ];

  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {rows
        .filter((row) => row.value !== null)
        .map((row) => (
          <div key={row.label}>
            <dt className="text-muted-foreground text-xs">{row.label}</dt>
            <dd className="text-sm whitespace-pre-line">{row.value}</dd>
          </div>
        ))}
      <div className="sm:col-span-2">
        <dt className="text-muted-foreground text-xs">Daños que ya tenía</dt>
        <dd>
          {form.damageZones.length === 0 ? (
            <span className="text-sm">Ninguno marcado</span>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {form.damageZones.map((mark) => (
                <li key={mark.zone} className="flex items-center gap-2">
                  <span className="bg-primary text-primary-foreground flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                    {getDamageNumber(form.damageZones, mark.zone)}
                  </span>
                  <span className="font-medium">{damageZoneLabels[mark.zone]}</span>
                  {mark.note ? <span className="text-muted-foreground">· {mark.note}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </dd>
      </div>
    </dl>
  );
}
