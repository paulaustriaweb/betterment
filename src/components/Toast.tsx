import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

import { ToastView } from './ToastView';

export interface ToastAction {
  label: string;
  /** May be async — a rejection is reported rather than swallowed. */
  onPress: () => unknown;
}

export interface ToastOptions {
  /** Shown as a button on the right — "Undo" after something was removed. */
  action?: ToastAction;
  tone?: 'default' | 'danger';
  /** What the toast is about: an activity's own icon, or a bin. A tick otherwise. */
  icon?: { name: string; color: string } | 'removed';
  durationMs?: number;
}

type Show = (message: string, options?: ToastOptions) => void;

const ToastContext = createContext<Show>(() => {});

/** Every action worth confirming calls this; it disappears on its own. */
export function useToast(): Show {
  return useContext(ToastContext);
}

export interface CurrentToast {
  key: number;
  message: string;
  options?: ToastOptions;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<CurrentToast | null>(null);
  const nextKey = useRef(0);

  // Only the toast that asked: an old one finishing its exit mustn't take a new one along.
  const dismiss = useCallback((key: number) => setToast((now) => (now?.key === key ? null : now)), []);

  const show = useCallback<Show>((message, options) => {
    nextKey.current += 1;
    setToast({ key: nextKey.current, message, options });
  }, []);

  // Undo is a write like any other. Unguarded, a failed one threw out of a press
  // handler and said nothing.
  const runAction = useCallback(
    async (action: ToastAction) => {
      // Gone at once, so a second tap can't undo twice.
      setToast(null);
      try {
        await action.onPress();
        show(action.label === 'Undo' ? 'Undone.' : 'Done.');
      } catch (error) {
        console.error(`toast action failed: ${action.label}`, error);
        show(`Couldn't ${action.label.toLowerCase()} that — try again.`, { tone: 'danger' });
      }
    },
    [show]
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast ? <ToastView key={toast.key} current={toast} onDismiss={dismiss} onAction={runAction} /> : null}
    </ToastContext.Provider>
  );
}
