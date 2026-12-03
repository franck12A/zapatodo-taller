import { useState } from 'react';

import { api } from '../api';
import {
  NEXT_ACTIONS,
  STATUS_LABEL,
  formatDate,
  formatDateTime,
  formatMoney,
  formatPhone,
  whatsappLink,
} from '../format';
import type { Order, OrderStatus } from '../types';
import { Drawer } from './Overlays';
import { StatusPill } from './StatusPill';
import { useToast } from './Toast';
import { IconPhone, IconWhatsApp } from './Icons';

interface OrderDrawerProps {
  order: Order;
  onClose: () => void;
  onChanged: (order: Order) => void;
}

export function OrderDrawer({ order, onClose, onChanged }: OrderDrawerProps) {
  const toast = useToast();
  const [busy, setBusy] = useState<OrderStatus | 'notify' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const balance = order.price - order.deposit;
  const actions = NEXT_ACTIONS[order.status];

  async function changeStatus(to: OrderStatus) {
    setBusy(to);
    setError(null);

    try {
      const updated = await api.changeOrderStatus(order.id, to);
      onChanged(updated);
      toast.success(`Orden #${updated.number}: ${STATUS_LABEL[updated.status]}.`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo cambiar el estado.',
      );
    } finally {
      setBusy(null);
    }
  }

  async function notifyByWhatsApp() {
    const message =
      order.status === 'LISTO'
        ? `Hola ${order.customer.name}, te escribimos de Zapatodo: tu pedido #${order.number} está listo para retirar.`
        : `Hola ${order.customer.name}, te escribimos de Zapatodo por tu pedido #${order.number}.`;

    // Se abre antes del await para que el navegador no bloquee la pestaña.
    window.open(
      whatsappLink(order.customer.phone, message),
      '_blank',
      'noopener,noreferrer',
    );

    setBusy('notify');
    setError(null);

    try {
      const updated = await api.markOrderNotified(order.id);
      onChanged(updated);
      toast.success('Orden marcada como avisada.');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo marcar la orden como avisada.',
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <Drawer
      title={`Orden #${order.number}`}
      subtitle={`Ingresó el ${formatDate(order.createdAt)}`}
      onClose={onClose}
      footer={
        actions.length > 0 ? (
          <div className="panel-actions">
            {actions.map((action) => (
              <button
                key={action.to}
                type="button"
                className={
                  action.tone === 'primary'
                    ? 'btn btn--primary'
                    : action.tone === 'danger'
                      ? 'btn btn--quiet-danger'
                      : 'btn'
                }
                onClick={() => void changeStatus(action.to)}
                disabled={busy !== null}
              >
                {busy === action.to ? 'Guardando…' : action.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="panel-note">
            La orden está {STATUS_LABEL[order.status].toLowerCase()}; no admite
            más cambios.
          </p>
        )
      }
    >
      <div className="detail-status">
        <StatusPill status={order.status} />
        {order.notifiedAt ? (
          <span className="tag">Avisada el {formatDate(order.notifiedAt)}</span>
        ) : null}
        {order.repairType ? (
          <span className="tag">{order.repairType.name}</span>
        ) : null}
      </div>

      <p className="detail-description">{order.description}</p>

      <section className="detail-block">
        <h3>Cliente</h3>
        <p className="detail-name">{order.customer.name}</p>
        <a className="link" href={`tel:${order.customer.phone}`}>
          <IconPhone size={15} />
          {formatPhone(order.customer.phone)}
        </a>
      </section>

      <section className="detail-block">
        <h3>Cuenta</h3>
        <dl className="facts">
          <div>
            <dt>Precio</dt>
            <dd>{formatMoney(order.price)}</dd>
          </div>
          <div>
            <dt>Seña</dt>
            <dd>{formatMoney(order.deposit)}</dd>
          </div>
          <div>
            <dt>Saldo a cobrar</dt>
            <dd className="fact-strong">{formatMoney(balance)}</dd>
          </div>
          <div>
            <dt>Fecha estimada</dt>
            <dd>
              {order.estimatedDate ? formatDate(order.estimatedDate) : '—'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="detail-block">
        <h3>Historial</h3>
        <ol className="timeline">
          {order.history.map((entry) => (
            <li key={entry.id}>
              <span className="timeline-dot" aria-hidden="true" />
              <span className="timeline-text">
                {entry.from
                  ? `${STATUS_LABEL[entry.from]} → ${STATUS_LABEL[entry.to]}`
                  : `Ingreso · ${STATUS_LABEL[entry.to]}`}
              </span>
              <span className="timeline-date">
                {formatDateTime(entry.createdAt)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="button"
        className="btn btn--block btn--whatsapp"
        onClick={() => void notifyByWhatsApp()}
        disabled={busy !== null}
      >
        <IconWhatsApp size={18} />
        {busy === 'notify' ? 'Buscando WhatsApp…' : 'Avisar por WhatsApp'}
      </button>
    </Drawer>
  );
}
