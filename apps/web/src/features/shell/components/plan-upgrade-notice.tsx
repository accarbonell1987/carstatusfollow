import { Button } from '@core/ui';
import { SparklesIcon } from 'lucide-react';

import { planModuleLabels, planModuleRequiredPlans } from '@/shared';
import type { PlanModule } from '@/types/entities';

interface PlanUpgradeNoticeProps {
  module: PlanModule;
  /** Where the plan is changed, for whoever may change it; without it, who to ask. */
  changePlanHref?: string | undefined;
}

/** In place of a screen the plan does not include: what opens it and where to get it. */
export function PlanUpgradeNotice({ module, changePlanHref }: PlanUpgradeNoticeProps) {
  return (
    <section className="container mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
      <SparklesIcon aria-hidden className="text-primary size-10" />
      <h1 className="text-2xl font-semibold tracking-tight">
        Disponible en el plan {planModuleRequiredPlans[module]}
      </h1>
      <p className="text-muted-foreground">
        {planModuleLabels[module]} no está en el plan de tu organización. Lo que ya cargaste queda
        guardado y vuelve a aparecer al cambiar de plan.
      </p>
      {changePlanHref ? (
        <Button asChild>
          <a href={changePlanHref} target="_top">
            Ver planes en Corehub
          </a>
        </Button>
      ) : (
        <p className="text-muted-foreground text-sm">
          El plan lo cambia el dueño del taller desde Corehub.
        </p>
      )}
    </section>
  );
}
