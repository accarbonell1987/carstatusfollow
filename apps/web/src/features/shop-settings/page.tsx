'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@core/ui';
import { StoreIcon } from 'lucide-react';
import { useState } from 'react';

import {
  AssistantStatusCard,
  AssistantUsageCard,
  ClaudeAssistantCard,
  CustomerNoticesCard,
  ShopLogoCard,
  ShopProfileForm,
  LanguageModelsCard,
  VoiceAssistantCard,
} from './components';
import {
  useAssistantSettings,
  useAssistantUsage,
  useCustomerNoticeSettings,
  useSettingsSection,
  useShopSettings,
} from './hooks';
import { SETTINGS_SECTIONS, type SettingsSection } from './shop-settings.constants';

import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { DeleteConfirmationDialog } from '@/shared/components';

/**
 * The shop's own settings, one tab per section: its data (logo, name, contact details, money,
 * clock), the customer notices when the plan has the portal, and the reception assistant.
 */
export function ShopSettingsPage() {
  const settings = useShopSettings();
  const { canConfigureShop } = usePermissions();
  const { hasPortal } = usePlan();
  const notices = useCustomerNoticeSettings(hasPortal);
  const assistant = useAssistantSettings();
  const usage = useAssistantUsage(canConfigureShop && assistant.saved?.isConfigured === true);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);
  const available = SETTINGS_SECTIONS.filter(({ id }) => id !== 'notices' || hasPortal);
  const { section, setSection } = useSettingsSection(available.map(({ id }) => id));

  const handleRemoveLogo = async () => {
    if (await settings.removeLogo()) {
      setIsRemoveOpen(false);
    }
  };

  if (!settings.formData) {
    return null;
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 flex items-center gap-3">
        <StoreIcon className="text-primary h-8 w-8" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Taller</h1>
          <p className="text-muted-foreground text-sm">
            Cómo se presenta el taller, qué avisos recibe el cliente y el asistente de recepción.
          </p>
        </div>
      </div>

      <Tabs
        value={section}
        onValueChange={(value) => {
          setSection(value as SettingsSection);
        }}
      >
        <TabsList className="mb-6 w-full">
          {available.map(({ id, label }) => (
            <TabsTrigger key={id} value={id}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="profile" className="flex flex-col gap-6">
          <ShopLogoCard
            shopName={settings.formData.name}
            logoUrl={settings.logoUrl}
            isUploading={settings.isUploadingLogo}
            isRemoving={settings.isRemovingLogo}
            onPick={
              canConfigureShop
                ? (file) => {
                    void settings.uploadLogo(file);
                  }
                : undefined
            }
            onRemove={
              canConfigureShop
                ? () => {
                    setIsRemoveOpen(true);
                  }
                : undefined
            }
          />
          <ShopProfileForm
            formData={settings.formData}
            location={settings.location}
            isValid={settings.isValid}
            isSaving={settings.isSaving}
            onFormChange={canConfigureShop ? settings.setFormData : undefined}
            onSubmit={() => {
              void settings.save();
            }}
          />
        </TabsContent>

        <TabsContent value="notices" className="flex flex-col gap-6">
          {hasPortal && notices.formData ? (
            <CustomerNoticesCard
              formData={notices.formData}
              isDirty={notices.isDirty}
              isSaving={notices.isSaving}
              onFormChange={canConfigureShop ? notices.setFormData : undefined}
              onSubmit={() => {
                void notices.save();
              }}
            />
          ) : null}
        </TabsContent>

        <TabsContent value="assistant" className="flex flex-col gap-6">
          {assistant.saved ? <AssistantStatusCard settings={assistant.saved} /> : null}
          {assistant.saved && assistant.formData ? (
            <ClaudeAssistantCard
              settings={assistant.saved}
              formData={assistant.formData}
              isDirty={assistant.isClaudeDirty}
              isSaving={assistant.isSaving}
              currency={settings.formData.currency}
              onFormChange={canConfigureShop ? assistant.setFormData : undefined}
              onSave={() => {
                void assistant.saveClaude();
              }}
              onRemoveKey={() => {
                void assistant.removeKey();
              }}
              sample={assistant.sample}
              onSampleChange={assistant.setSample}
              trial={assistant.trial}
              isTrying={assistant.isTrying}
              onTry={() => {
                void assistant.tryOut();
              }}
            />
          ) : null}
          {canConfigureShop && assistant.saved && assistant.formData ? (
            <VoiceAssistantCard
              settings={assistant.saved}
              formData={assistant.formData}
              isDirty={assistant.isVoiceDirty}
              isSaving={assistant.isSaving}
              missingKey={assistant.missingVoiceKey}
              onFormChange={assistant.setFormData}
              onSave={() => {
                void assistant.saveVoice();
              }}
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
          ) : null}
          {canConfigureShop && assistant.saved && assistant.formData ? (
            <LanguageModelsCard
              settings={assistant.saved}
              formData={assistant.formData}
              isDirty={assistant.isModelsDirty}
              isSaving={assistant.isSaving}
              isKeyMissing={assistant.isKeyMissing}
              onFormChange={assistant.setFormData}
              onSave={() => {
                void assistant.saveModels();
              }}
            />
          ) : null}
          {canConfigureShop && assistant.saved?.isConfigured ? (
            <AssistantUsageCard
              usage={usage.usage}
              days={usage.days}
              isLoading={usage.isLoading}
              onDaysChange={usage.setDays}
            />
          ) : null}
        </TabsContent>
      </Tabs>

      <DeleteConfirmationDialog
        open={isRemoveOpen}
        onOpenChange={setIsRemoveOpen}
        entityType="logo"
        itemName="el logo del taller"
        onConfirm={() => {
          void handleRemoveLogo();
        }}
        loading={settings.isRemovingLogo}
      />
    </div>
  );
}
