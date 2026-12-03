import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

import { IconClose } from './Icons';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Comportamiento común de diálogos: bloquea el scroll del documento, enfoca el
 * primer campo, encierra el Tab dentro del panel, cierra con Escape y devuelve
 * el foco al control que abrió el panel.
 */
function useDialogBehavior<T extends HTMLElement>(
  onClose: () => void,
): RefObject<T | null> {
  const panelRef = useRef<T>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const panel = panelRef.current;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    const firstField =
      panel?.querySelector<HTMLElement>('input:not([disabled]), textarea:not([disabled])') ??
      panel?.querySelector<HTMLElement>(FOCUSABLE);

    (firstField ?? panel)?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeRef.current();
        return;
      }

      if (event.key !== 'Tab' || !panel) {
        return;
      }

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((element) => element.getClientRects().length > 0);

      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, []);

  return panelRef;
}

interface PanelProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

function PanelHeader({
  titleId,
  title,
  subtitle,
  onClose,
}: {
  titleId: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}) {
  return (
    <header className="panel-head">
      <div>
        <h2 id={titleId}>{title}</h2>
        {subtitle ? <p className="panel-subtitle">{subtitle}</p> : null}
      </div>
      <button
        type="button"
        className="icon-btn"
        onClick={onClose}
        aria-label="Cerrar"
      >
        <IconClose size={18} />
      </button>
    </header>
  );
}

export function Drawer({ title, subtitle, onClose, children, footer }: PanelProps) {
  const titleId = useId();
  const panelRef = useDialogBehavior<HTMLElement>(onClose);

  return createPortal(
    <div className="overlay overlay--drawer">
      <button
        type="button"
        className="overlay-backdrop"
        onClick={onClose}
        aria-label="Cerrar panel"
        tabIndex={-1}
      />
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={panelRef}
        tabIndex={-1}
      >
        <PanelHeader
          titleId={titleId}
          title={title}
          subtitle={subtitle}
          onClose={onClose}
        />
        <div className="panel-body">{children}</div>
        {footer ? <footer className="panel-foot">{footer}</footer> : null}
      </aside>
    </div>,
    document.body,
  );
}

export function Modal({ title, subtitle, onClose, children, footer }: PanelProps) {
  const titleId = useId();
  const panelRef = useDialogBehavior<HTMLDivElement>(onClose);

  return createPortal(
    <div className="overlay">
      <button
        type="button"
        className="overlay-backdrop"
        onClick={onClose}
        aria-label="Cerrar diálogo"
        tabIndex={-1}
      />
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={panelRef}
        tabIndex={-1}
      >
        <PanelHeader
          titleId={titleId}
          title={title}
          subtitle={subtitle}
          onClose={onClose}
        />
        <div className="panel-body">{children}</div>
        {footer ? <footer className="panel-foot">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}
