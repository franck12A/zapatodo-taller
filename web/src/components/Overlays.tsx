import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { IconClose } from './Icons';

function useDismissable(onClose: () => void): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);
}

interface PanelProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function Drawer({ title, subtitle, onClose, children, footer }: PanelProps) {
  useDismissable(onClose);

  return createPortal(
    <div className="overlay overlay--drawer">
      <button
        type="button"
        className="overlay-backdrop"
        onClick={onClose}
        aria-label="Cerrar panel"
        tabIndex={-1}
      />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={title}>
        <header className="panel-head">
          <div>
            <h2>{title}</h2>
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
        <div className="panel-body">{children}</div>
        {footer ? <footer className="panel-foot">{footer}</footer> : null}
      </aside>
    </div>,
    document.body,
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
}: PanelProps) {
  useDismissable(onClose);

  return createPortal(
    <div className="overlay">
      <button
        type="button"
        className="overlay-backdrop"
        onClick={onClose}
        aria-label="Cerrar diálogo"
        tabIndex={-1}
      />
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <header className="panel-head">
          <div>
            <h2>{title}</h2>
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
        <div className="panel-body">{children}</div>
        {footer ? <footer className="panel-foot">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}
