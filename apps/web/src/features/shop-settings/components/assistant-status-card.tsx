import { Badge, Card, CardDescription, CardHeader, CardTitle, CardContent } from '@core/ui';

import { savedOpenAiKeyHint } from '../shop-settings.types';

import type { AssistantSettings } from '@/types/entities';

interface AccountStatus {
  href: string;
  name: string;
  role: string;
  /** "…a1B2" when connected; null without a key. */
  connected: string | null;
}

function voiceStatus(settings: AssistantSettings): AccountStatus {
  const { transcription } = settings;
  if (transcription.provider === 'deepgram') {
    return {
      href: '#assistant-voice',
      name: 'Deepgram',
      role: 'Voz a texto',
      connected: transcription.isConfigured ? `…${transcription.keyHint ?? ''}` : null,
    };
  }
  const hint = savedOpenAiKeyHint(settings);
  return {
    href: '#assistant-voice',
    name: 'OpenAI',
    role: 'Voz a texto y voz para escuchar',
    connected: hint === null ? null : `…${hint}`,
  };
}

/** DeepSeek shows only once the owner gives it a task or loads its key. */
function deepseekStatus(settings: AssistantSettings): AccountStatus | null {
  const tasks = [
    settings.reception.provider === 'deepseek' ? 'Recepción y diagnóstico' : null,
    settings.summary.provider === 'deepseek' ? 'Resúmenes del historial' : null,
  ].filter((task) => task !== null);
  if (tasks.length === 0 && !settings.deepseek.isConfigured) {
    return null;
  }
  return {
    href: '#assistant-models',
    name: 'DeepSeek',
    role: tasks.length > 0 ? tasks.join(' y ') : 'Sin tareas asignadas',
    connected: settings.deepseek.isConfigured ? `…${settings.deepseek.keyHint ?? ''}` : null,
  };
}

/**
 * The assistant at a glance: it runs on the shop's own accounts, each with its key and its
 * bill. Each tile jumps to its section.
 */
export function AssistantStatusCard({ settings }: { settings: AssistantSettings }) {
  const accounts: AccountStatus[] = [
    {
      href: '#assistant-claude',
      name: 'Claude',
      role: 'La IA que entiende y completa',
      connected: settings.isConfigured ? `…${settings.keyHint ?? ''}` : null,
    },
    voiceStatus(settings),
    ...[deepseekStatus(settings)].filter((account) => account !== null),
  ];

  return (
    <Card>
      <CardHeader className="gap-2">
        <CardTitle>Asistente de recepción</CardTitle>
        <CardDescription>
          Funciona con cuentas del taller, cada una con su clave y su cobro: Claude entiende lo que
          se escribe o se dicta y completa la orden; OpenAI pasa la voz a texto y lee en voz alta.
          En «Qué IA hace cada tarea» podés pasar la recepción o los resúmenes a OpenAI o DeepSeek.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-2">
        {accounts.map((account) => (
          <a
            key={account.name}
            href={account.href}
            className="hover:bg-muted/50 flex items-center justify-between gap-3 rounded-lg border p-4"
          >
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">{account.name}</span>
              <span className="text-muted-foreground text-sm">{account.role}</span>
            </span>
            {account.connected === null ? (
              <Badge variant="outline">Sin clave</Badge>
            ) : (
              <Badge>Conectada · {account.connected}</Badge>
            )}
          </a>
        ))}
      </CardContent>
    </Card>
  );
}
