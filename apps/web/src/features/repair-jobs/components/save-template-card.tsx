import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { LayoutTemplateIcon } from 'lucide-react';

interface SaveTemplateCardProps {
  onSave: () => void;
}

/** Turns this repair's stages into a template for the next similar job. */
export function SaveTemplateCard({ onSave }: SaveTemplateCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Plantilla
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3">
        <p className="text-sm">
          Guardá estas etapas para la próxima reparación parecida. Cambiar una plantilla no toca las
          reparaciones abiertas.
        </p>
        <Button variant="outline" size="sm" onClick={onSave}>
          <LayoutTemplateIcon />
          Guardar como plantilla
        </Button>
      </CardContent>
    </Card>
  );
}
