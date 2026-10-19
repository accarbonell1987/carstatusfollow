import { WrenchIcon } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import {
  getRowClickAction,
  pickRowActions,
  splitMobileColumns,
  type DataTableColumn,
} from './data-table';

const plainClick = {
  isOnControl: false,
  isInsideRow: true,
  hasTextSelection: false,
  button: 0,
  isModified: false,
};

describe('getRowClickAction', () => {
  it('opens the detail on a plain click', () => {
    expect(getRowClickAction(plainClick)).toBe('open');
  });

  it('leaves buttons, links and fields of the row alone', () => {
    expect(getRowClickAction({ ...plainClick, isOnControl: true })).toBe('ignore');
  });

  it('ignores clicks from a dialog or menu opened from the row', () => {
    expect(getRowClickAction({ ...plainClick, isInsideRow: false })).toBe('ignore');
  });

  it('does not navigate while the person selects text', () => {
    expect(getRowClickAction({ ...plainClick, hasTextSelection: true })).toBe('ignore');
  });

  it('opens a new tab with Ctrl/Cmd or the middle button, like a link', () => {
    expect(getRowClickAction({ ...plainClick, isModified: true })).toBe('open-in-new-tab');
    expect(getRowClickAction({ ...plainClick, button: 1 })).toBe('open-in-new-tab');
  });

  it('ignores the right button', () => {
    expect(getRowClickAction({ ...plainClick, button: 2 })).toBe('ignore');
  });
});

describe('splitMobileColumns', () => {
  const column = (key: string, mobile?: DataTableColumn<string>['mobile']) => ({
    key,
    header: key,
    render: (item: string) => item,
    mobile,
  });

  it('groups columns by their slot, in order, and leaves out the unmarked ones', () => {
    const slots = splitMobileColumns([
      column('plate', 'title'),
      column('owner', 'detail'),
      column('sku'),
      column('model', 'detail'),
      column('total', 'aside'),
      column('answer', 'footer'),
    ]);
    expect(slots.title.map((item) => item.key)).toEqual(['plate']);
    expect(slots.detail.map((item) => item.key)).toEqual(['owner', 'model']);
    expect(slots.aside.map((item) => item.key)).toEqual(['total']);
    expect(slots.footer.map((item) => item.key)).toEqual(['answer']);
  });
});

describe('pickRowActions', () => {
  it('drops the actions left out with null and keeps the order', () => {
    const action = (key: string) => ({ key, label: key, icon: WrenchIcon, onSelect: vi.fn() });
    expect(
      pickRowActions(action('history'), null, action('delete')).map((item) => item.key)
    ).toEqual(['history', 'delete']);
  });
});
