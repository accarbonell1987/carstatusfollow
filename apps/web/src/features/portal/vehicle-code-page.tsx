'use client';

import { Button } from '@core/ui';
import { CircleAlertIcon, MailCheckIcon, QrCodeIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { PortalHeader, PortalMessage, PortalPreviewCard, RequestLinkForm } from './components';
import { useVehicleCode } from './hooks';

import { routes } from '@/shared';

/** Where the QR sticker on the vehicle leads: ask for a link to the email the shop has. */
export function PortalVehicleCodePage() {
  const { code } = useParams<{ code: string }>();
  const { summary, loadError, hasSession, requestLink, isRequesting, requestError, isRequested } =
    useVehicleCode(code);

  if (loadError) {
    return (
      <>
        <PortalHeader title="CarStatus" />
        <main className="px-4">
          <PortalMessage
            icon={CircleAlertIcon}
            title="No encontramos este vehículo"
            description={loadError}
          />
        </main>
      </>
    );
  }

  if (!summary) {
    return null;
  }

  const vehicleName = `${summary.vehicle.make} ${summary.vehicle.model}`;

  return (
    <>
      <PortalHeader title={summary.shop.name} logoUrl={summary.shop.logoUrl} />
      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4">
        {isRequested ? (
          <PortalMessage
            icon={MailCheckIcon}
            illustration="messages"
            title="Revisá tu email"
            description="Si es el email que tiene el taller, en unos minutos te llega el link para entrar. Mirá también en spam."
          />
        ) : (
          <PortalMessage
            icon={QrCodeIcon}
            title={vehicleName}
            description={
              summary.emailOnFile
                ? `Para ver cómo va, el historial y los próximos services, te mandamos un link al email que tiene ${summary.shop.name}.`
                : `${summary.shop.name} todavía no tiene tu email. Pedile que te mande el link por WhatsApp.`
            }
          >
            <div className="flex flex-col gap-4">
              {summary.emailOnFile ? (
                <RequestLinkForm
                  onSubmit={(email) => {
                    void requestLink(email);
                  }}
                  isSubmitting={isRequesting}
                  errorMessage={requestError}
                />
              ) : null}
              {hasSession ? (
                <Button variant="outline" asChild>
                  <Link href={routes.portal}>Ya entré antes: ver mis vehículos</Link>
                </Button>
              ) : null}
            </div>
          </PortalMessage>
        )}
        <PortalPreviewCard />
      </main>
    </>
  );
}
