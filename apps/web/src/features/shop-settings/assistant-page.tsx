'use client';

import { SparklesIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import {
  assistantTaskRows,
  isAssistantOn,
  languageProviderName,
  type AssistantPanel,
} from './assistant-overview';
import {
  AssistantOverviewCard,
  AssistantPanelSheet,
  AssistantTasksCard,
  AssistantUsageCard,
  SettingsPageHeader,
  ShopKnowledgeCard,
  ShopKnowledgeFields,
  TryReceptionFields,
} from './components';
import { useAssistantSettings, useAssistantUsage } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
import { usePlanUsage } from '@/hooks/use-plan-usage';
import { useStaffSession } from '@/hooks/use-staff-session';

interface PanelView {
  title: string;
  description: string;
  body: ReactNode;
  /** Missing for a panel that only tries things out. */
  onSave?: (() => void) | undefined;
  canSave?: boolean | undefined;
}

/**
 * The assistant's page: which AI does each task (included in the plan, nothing to load or pick),
 * what every AI reads about the shop, and the owner's usage. The owner edits what the assistant
 * reads, and tries it, in a side panel.
 */
export function AssistantSettingsPage() {
  const { canConfigureShop } = usePermissions();
  const { profile } = useStaffSession();
  const assistant = useAssistantSettings();
  const { saved, formData } = assistant;
  const isOn = saved !== null && isAssistantOn(saved);
  const usage = useAssistantUsage(canConfigureShop && isOn);
  const planUsage = usePlanUsage();

  if (!saved || !formData) {
    return null;
  }

  const panels: Record<AssistantPanel, PanelView> = {
    knowledge: {
      title: 'Cómo trabaja el taller',
      description: 'Lo leen todas las tareas del asistente.',
      body: (
        <ShopKnowledgeFields
          formData={formData}
          isSaving={assistant.isSaving}
          onFormChange={assistant.setFormData}
        />
      ),
      onSave: () => {
        void assistant.save();
      },
      canSave: assistant.isDirty,
    },
    try: {
      title: 'Probar la recepción',
      description: 'Un relato de ejemplo, para ver qué arma la IA antes de usarla en el mostrador.',
      body: (
        <TryReceptionFields
          providerName={languageProviderName(saved.reception.provider)}
          currency={profile.shop.currency}
          sample={assistant.sample}
          onSampleChange={assistant.setSample}
          trial={assistant.trial}
          isTrying={assistant.isTrying}
          onTry={() => {
            void assistant.tryOut();
          }}
        />
      ),
    },
  };
  const panel = assistant.panel === null ? null : panels[assistant.panel];

  return (
    <div className="container mx-auto flex flex-col gap-6 px-4 py-8">
      <SettingsPageHeader
        icon={SparklesIcon}
        title="Asistente"
        description="La IA que completa recepciones, diagnósticos y resúmenes, y la que dicta y lee en voz alta. Viene incluida en el plan."
      />
      <AssistantOverviewCard
        isOn={isOn}
        usage={canConfigureShop ? usage.usage : null}
        days={usage.days}
        credits={planUsage?.aiCredits ?? null}
      />
      <AssistantTasksCard rows={assistantTaskRows(saved)} />
      {canConfigureShop ? (
        <>
          <ShopKnowledgeCard
            instructions={saved.instructions}
            vocabulary={saved.vocabulary}
            canTry={saved.reception.isConfigured}
            onEdit={assistant.openPanel}
          />
          {isOn ? (
            <AssistantUsageCard
              usage={usage.usage}
              days={usage.days}
              isLoading={usage.isLoading}
              onDaysChange={usage.setDays}
            />
          ) : null}
          <AssistantPanelSheet
            isOpen={panel !== null}
            title={panel?.title ?? ''}
            description={panel?.description ?? ''}
            onClose={assistant.closePanel}
            onSave={panel?.onSave}
            canSave={panel?.canSave}
            isSaving={assistant.isSaving}
          >
            {panel?.body}
          </AssistantPanelSheet>
        </>
      ) : null}
    </div>
  );
}
