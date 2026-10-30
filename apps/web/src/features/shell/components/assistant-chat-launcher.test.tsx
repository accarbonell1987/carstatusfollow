import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import { AssistantChatLauncher } from './assistant-chat-launcher';

it('names the assistant launcher for people and assistive technology', () => {
  const markup = renderToStaticMarkup(<AssistantChatLauncher onOpen={vi.fn()} />);

  expect(markup).toContain('aria-label="Abrir asistente"');
  expect(markup).toContain('title="Abrir asistente"');
});
