'use client';

import { StoreIcon } from 'lucide-react';
import { useState } from 'react';

import {
  AssistantCard,
  AssistantUsageCard,
  CustomerNoticesCard,
  ShopLogoCard,
  ShopProfileForm,
} from './components';
import {
  useAssistantSettings,
  useAssistantUsage,
  useCustomerNoticeSettings,
  useShopSettings,
} from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { DeleteConfirmationDialog } from '@/shared/components';

/**
 * The shop's own profile: its logo, name, contact details, money, clock, customer notices and
 * reception assistant.
 */
export function ShopSettingsPage() {
  const settings = useShopSettings();
  const { canConfigureShop } = usePermissions();
  const { hasPortal } = usePlan();
  const notices = useCustomerNoticeSettings(hasPortal);
  const assistant = useAssistantSettings();
  const usage = useAssistantUsage(canConfigureShop && assistant.saved?.isConfigured === true);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);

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
            Cómo se presenta el taller, cómo llegar y cómo cobra.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-6">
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
        {assistant.saved && assistant.formData ? (
          <AssistantCard
            settings={assistant.saved}
            formData={assistant.formData}
            isDirty={assistant.isDirty}
            isSaving={assistant.isSaving}
            currency={settings.formData.currency}
            onFormChange={canConfigureShop ? assistant.setFormData : undefined}
            onSave={() => {
              void assistant.save();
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
        {canConfigureShop && assistant.saved?.isConfigured ? (
          <AssistantUsageCard
            usage={usage.usage}
            days={usage.days}
            isLoading={usage.isLoading}
            onDaysChange={usage.setDays}
          />
        ) : null}
      </div>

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
