import type { ReactNode } from 'react';

interface FormActionsProps {
  children: ReactNode;
}

/**
 * The button row at the end of a form outside a dialog. Same rule as the dialogs' footer:
 * the negative action (cancel, discard) goes first, on the left, and the positive one
 * (save, confirm) last, on the right. On a phone they stack with the positive one on top.
 */
export function FormActions({ children }: FormActionsProps) {
  return <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{children}</div>;
}
