// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ShopHeader } from './shop-header';

import { button, click, renderComponent } from '@/test-utils/render-component';

vi.mock('./mobile-navigation', () => ({ MobileNavigation: () => null }));
vi.mock('./desktop-navigation', () => ({ DesktopNavigation: () => null }));
vi.mock('@/shared/components', () => ({ ShopBrand: () => null }));

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});

const render = async (onAssistantClick: (() => void) | null) => {
  mounted = await renderComponent(
    <ShopHeader
      shopName="Taller"
      shopLogoUrl={null}
      userName="Ana"
      roleLabel="Dueño"
      groups={[]}
      helpHref="/help"
      isHelpActive={false}
      activeHref={null}
      newReceptionHref={null}
      onSearchClick={vi.fn()}
      onAssistantClick={onAssistantClick}
      onFeedbackClick={vi.fn()}
    />
  );
};

describe('ShopHeader: Asistente', () => {
  it('opens the assistant from its button', async () => {
    const onAssistantClick = vi.fn();
    await render(onAssistantClick);

    await click(button('Asistente'));

    expect(onAssistantClick).toHaveBeenCalledOnce();
  });

  it('has no assistant button for a role that cannot use it', async () => {
    await render(null);

    expect(button('Asistente')).toBeNull();
  });
});
