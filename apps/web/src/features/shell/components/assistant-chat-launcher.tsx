import { Button } from '@core/ui';
import { MessageCircleIcon } from 'lucide-react';

interface AssistantChatLauncherProps {
  onOpen: () => void;
}

/** Keeps the shop assistant within reach without crowding the navigation. */
export function AssistantChatLauncher({ onOpen }: AssistantChatLauncherProps) {
  return (
    <Button
      type="button"
      size="icon-lg"
      className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 rounded-full shadow-lg"
      aria-label="Abrir asistente"
      title="Abrir asistente"
      onClick={onOpen}
    >
      <MessageCircleIcon aria-hidden="true" />
    </Button>
  );
}
