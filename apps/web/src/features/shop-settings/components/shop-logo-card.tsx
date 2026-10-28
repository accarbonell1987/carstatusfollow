import { Button, CardContent } from '@core/ui';
import { ImageIcon, Trash2Icon, UploadIcon } from 'lucide-react';
import { useRef } from 'react';

import { CollapsibleCard } from '@/shared/components';

interface ShopLogoCardProps {
  shopName: string;
  logoUrl: string | null;
  isUploading: boolean;
  isRemoving: boolean;
  /** Without it the card only shows the logo: changing it is the owner's call. */
  onPick?: ((file: File) => void) | undefined;
  onRemove?: (() => void) | undefined;
}

/** The logo the header, the portal and every email to customers show. */
export function ShopLogoCard({
  shopName,
  logoUrl,
  isUploading,
  isRemoving,
  onPick,
  onRemove,
}: ShopLogoCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isBusy = isUploading || isRemoving;

  return (
    <CollapsibleCard
      title="Logo"
      description="Va arriba de los emails a tus clientes, en el portal y en el encabezado. Sin logo se muestra el nombre del taller."
      summary={logoUrl ? 'Con logo' : 'Sin logo: se muestra el nombre del taller'}
    >
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="bg-muted/40 flex h-24 w-full items-center justify-center rounded-md border p-3 sm:w-48">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- served by the API, not optimizable by next/image
            <img src={logoUrl} alt={shopName} className="max-h-full max-w-full object-contain" />
          ) : (
            <ImageIcon className="text-muted-foreground h-8 w-8" aria-label="Sin logo" />
          )}
        </div>
        {onPick ? (
          <div className="flex flex-col gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              aria-label="Elegir logo"
              onChange={(event) => {
                const file = event.target.files?.[0];
                // Clearing lets the same file be picked again after a failed upload.
                event.target.value = '';
                if (file) {
                  onPick(file);
                }
              }}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={() => inputRef.current?.click()}
              >
                <UploadIcon />
                {isUploading ? 'Subiendo…' : logoUrl ? 'Cambiar logo' : 'Subir logo'}
              </Button>
              {logoUrl && onRemove ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isBusy}
                  onClick={onRemove}
                >
                  <Trash2Icon />
                  Quitar
                </Button>
              ) : null}
            </div>
            <p className="text-muted-foreground text-xs">
              PNG con fondo transparente queda mejor. JPG y WebP también sirven.
            </p>
          </div>
        ) : null}
      </CardContent>
    </CollapsibleCard>
  );
}
