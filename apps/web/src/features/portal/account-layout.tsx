'use client';

import { Button } from '@core/ui';
import { CircleAlertIcon, KeyRoundIcon, MessageSquareIcon } from 'lucide-react';

import { PortalHeader, PortalMessage } from './components';
import { shopWhatsAppLink } from './portal.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useFeedbackDialog } from '@/hooks/use-feedback-dialog';
import { usePortalSession } from '@/hooks/use-portal-session';
import { PortalSessionProvider } from '@/providers/portal-session-provider';
import { FeedbackDialog } from '@/shared/components';

/** The signed-in portal: requires a session opened from a link and shows the shop's name. */
export function PortalAccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalSessionProvider
      renderError={({ message, needsLink }) => (
        <>
          <PortalHeader title="CarStatus" />
          <main className="px-4">
            {needsLink ? (
              <PortalMessage icon={KeyRoundIcon} title="Entrá con tu link" description={message}>
                <p className="text-muted-foreground text-sm">
                  Escaneá el QR que el taller pegó en tu vehículo para pedirlo por email, o pedíselo
                  al taller por WhatsApp.
                </p>
              </PortalMessage>
            ) : (
              <PortalMessage
                icon={CircleAlertIcon}
                title="No pudimos abrir tus vehículos"
                description={message}
              />
            )}
          </main>
        </>
      )}
    >
      <AccountFrame>{children}</AccountFrame>
    </PortalSessionProvider>
  );
}

function AccountFrame({ children }: { children: React.ReactNode }) {
  const { overview, signOut, isSigningOut } = usePortalSession();
  const { portal } = useDomainServices();
  const feedbackDialog = useFeedbackDialog(portal.sendFeedback);

  return (
    <>
      <PortalHeader
        title={overview.shop.name}
        logoUrl={overview.shop.logoUrl}
        subtitle={overview.shop.slogan}
        customerName={overview.customer.name}
        whatsAppHref={shopWhatsAppLink(overview.shop.phone, overview.customer.name)}
        onSignOut={() => {
          void signOut();
        }}
        isSigningOut={isSigningOut}
      />
      <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6">
        {children}
        {/* Under everything else: it is about CarStatus, not about their car. */}
        <div className="flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              feedbackDialog.openDialog();
            }}
          >
            <MessageSquareIcon />
            ¿Algo para mejorar? Contanos
          </Button>
        </div>
      </main>
      <FeedbackDialog {...feedbackDialog.dialogProps} />
    </>
  );
}
