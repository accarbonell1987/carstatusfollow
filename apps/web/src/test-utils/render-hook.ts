import { act, createElement, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Runs a change the way a click would, then lets React and the promises it started settle. */
export async function inAct<T>(change: () => T | Promise<T>): Promise<T> {
  let value: T | undefined;
  await act(async () => {
    value = await change();
  });
  return value as T;
}

/**
 * Mounts a hook in jsdom and hands back what it returned last. Tests that use it declare
 * `// @vitest-environment jsdom`: the suite runs in node by default.
 */
export async function renderHook<Result, Props>(
  useHook: (props: Props) => Result,
  initialProps: Props
) {
  const current: { value: Result } = { value: undefined as Result };
  function Probe({ props }: { props: Props }): ReactElement | null {
    current.value = useHook(props);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  await inAct(() => {
    root.render(createElement(Probe, { props: initialProps }));
  });
  return {
    /** The hook's latest return value. */
    get result(): Result {
      return current.value;
    },
    rerender: (props: Props) =>
      inAct(() => {
        root.render(createElement(Probe, { props }));
      }),
    unmount: () =>
      inAct(() => {
        root.unmount();
      }),
  };
}
