import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { IconAlert, IconCheck, IconClose } from './Icons';

type ToastKind = 'success' | 'error';

interface ToastItem {
  id: number;
  kind: ToastKind;
  text: string;
}

interface ToastValue {
  success: (text: string) => void;
  error: (text: string) => void;
}

const ToastContext = createContext<ToastValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const remove = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (kind: ToastKind, text: string) => {
      const id = nextId.current++;
      setItems((current) => [...current.slice(-2), { id, kind, text }]);
      window.setTimeout(() => remove(id), 4800);
    },
    [remove],
  );

  const value = useMemo<ToastValue>(
    () => ({
      success: (text) => push('success', text),
      error: (text) => push('error', text),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((item) => (
          <div
            className="toast"
            key={item.id}
            data-kind={item.kind}
            role={item.kind === 'error' ? 'alert' : undefined}
          >
            <span className="toast-icon">
              {item.kind === 'success' ? (
                <IconCheck size={14} />
              ) : (
                <IconAlert size={14} />
              )}
            </span>
            <p>{item.text}</p>
            <button
              type="button"
              className="toast-close"
              onClick={() => remove(item.id)}
              aria-label="Cerrar aviso"
            >
              <IconClose size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastValue {
  const value = useContext(ToastContext);

  if (!value) {
    throw new Error('useToast necesita estar dentro de ToastProvider.');
  }

  return value;
}
