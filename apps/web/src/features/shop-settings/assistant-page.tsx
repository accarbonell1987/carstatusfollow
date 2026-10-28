'use client';

import { SparklesIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import {
  assistantKeyRows,
  assistantTaskRows,
  isAssistantOn,
  languageProviderName,
  type AssistantPanel,
} from './assistant-overview';
import {
  AssistantKeysCard,
  AssistantOverviewCard,
  AssistantPanelSheet,
  AssistantTasksCard,
  AssistantUsageCard,
  ClaudeKeyFields,
  DeepSeekKeyField,
  LanguageTaskFields,
  ShopKnowledgeCard,
  SettingsPageHeader,
  ShopKnowledgeFields,
  TryReceptionFields,
  VoiceSettingsFields,
} from './components';
import { useAssistantSettings, useAssistantUsage } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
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
 * The assistant's page: one short screen with who does each task, the shop's keys and what every
 * AI reads about the shop, plus the owner's usage. Each part folds, and changes in its own side
 * panel.
 */
export function AssistantSettingsPage() {
  const { canConfigureShop } = usePermissions();
  const { profile } = useStaffSession();
  const assistant = useAssistantSettings();
  const { saved, formData } = assistant;
  const isOn = saved !== null && isAssistantOn(saved);
  const usage = useAssistantUsage(canConfigureShop && isOn);

  if (!saved || !formData) {
    return null;
  }

  const fieldProps = {
    settings: saved,
    formData,
    isSaving: assistant.isSaving,
    onFormChange: assistant.setFormData,
  };
  const saveModels = () => {
    void assistant.saveModels();
  };
  const saveClaude = () => {
    void assistant.saveClaude();
  };

  const panels: Record<AssistantPanel, PanelView> = {
    reception: {
      title: 'Recepción y diagnóstico',
      description: 'Completar con IA en Nueva recepción y en la pestaña Diagnóstico de la orden.',
      body: (
        <LanguageTaskFields
          task="reception"
          isKeyMissing={assistant.isKeyMissing}
          {...fieldProps}
        />
      ),
      onSave: saveModels,
      canSave: assistant.isModelsDirty && !assistant.isKeyMissing(formData.receptionProvider),
    },
    summary: {
      title: 'Resúmenes del historial',
      description: 'Resumir y Preguntale al historial, en la pantalla del historial del vehículo.',
      body: (
        <LanguageTaskFields task="summary" isKeyMissing={assistant.isKeyMissing} {...fieldProps} />
      ),
      onSave: saveModels,
      canSave: assistant.isModelsDirty && !assistant.isKeyMissing(formData.summaryProvider),
    },
    voice: {
      title: 'Dictado y voz',
      description:
        'Quién pasa a texto lo que se dicta y quién lee los resúmenes en voz alta. La clave de OpenAI sirve también para las tareas que hace OpenAI.',
      body: (
        <VoiceSettingsFields
          {...fieldProps}
          missingKey={assistant.missingVoiceKey}
          voiceSample={assistant.voiceSample}
          heard={assistant.heard}
          isTranscribing={assistant.isTranscribing}
          onTryTranscription={() => {
            void assistant.tryTranscription();
          }}
          canTrySpeech={assistant.canTrySpeech}
          isLoadingVoice={assistant.isLoadingVoice}
          onTrySpeech={() => {
            void assistant.trySpeech();
          }}
        />
      ),
      onSave: () => {
        void assistant.saveVoice();
      },
      canSave: assistant.isVoiceDirty && assistant.missingVoiceKey === null,
    },
    'claude-key': {
      title: 'Clave de Claude',
      description: 'La cuenta de Anthropic del taller, para las tareas que hace Claude.',
      body: (
        <ClaudeKeyFields
          {...fieldProps}
          onRemoveKey={() => {
            void assistant.removeKey();
          }}
        />
      ),
      onSave: saveClaude,
      canSave: formData.apiKey.trim() !== '',
    },
    'deepseek-key': {
      title: 'Clave de DeepSeek',
      description: 'La cuenta de DeepSeek del taller, para las tareas que hace DeepSeek.',
      body: <DeepSeekKeyField {...fieldProps} />,
      onSave: saveModels,
      canSave: formData.deepseekKey.trim() !== '',
    },
    knowledge: {
      title: 'Cómo trabaja el taller',
      description: 'Lo leen todas las IAs del asistente, elijas la que elijas.',
      body: <ShopKnowledgeFields {...fieldProps} />,
      onSave: saveClaude,
      canSave: assistant.isClaudeDirty,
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
        description="La IA que completa recepciones, diagnósticos y resúmenes, y la que dicta y lee en voz alta."
      />
      <AssistantOverviewCard
        isOn={isOn}
        usage={canConfigureShop ? usage.usage : null}
        days={usage.days}
      />
      <AssistantTasksCard
        rows={assistantTaskRows(saved)}
        onEdit={canConfigureShop ? assistant.openPanel : undefined}
      />
      {canConfigureShop ? (
        <>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <AssistantKeysCard rows={assistantKeyRows(saved)} onEdit={assistant.openPanel} />
            <ShopKnowledgeCard
              instructions={saved.instructions}
              vocabulary={saved.vocabulary}
              canTry={saved.reception.isConfigured}
              onEdit={assistant.openPanel}
            />
          </div>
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
