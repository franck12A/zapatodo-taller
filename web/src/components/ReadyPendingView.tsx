import { useEffect, useState } from 'react';

import { api } from '../api';
import {
  daysSince,
  formatDate,
  formatMoney,
  formatPhone,
  pickupMessage,
  whatsappLink,
} from '../format';
import type { Order } from '../types';
import { IconClock, IconRefresh, IconWhatsApp } from './Icons';
import { useToast } from './Toast';

const DAY_OPTIONS = [0, 3, 7, 14] as const;

interface BusyState {
  id: string;
  action: 'notify' | 'pickup';
}

export function ReadyPendingView() {
  const toast = useToast();
  const [days, setDays] = useState<number>(0);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<BusyState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setOrders(null);
    setError(null);

    api
      .listReadyPending(days)
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'No se pudieron cargar las órdenes para retirar.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [days, reloadKey]);

  async function notify(order: Order) {
    // Se abre antes del await para que el navegador no bloquee la pestaña.
    window.open(
      whatsappLink(order.customer.phone, pickupMessage(order)),
      '_blank',
      'noopener,noreferrer',
    );

    setBusy({ id: order.id, action: 'notify' });
    setError(null);

    try {
      const updated = await api.markOrderNotified(order.id);
      setOrders((current) =>
        current
          ? current.map((item) => (item.id === updated.id ? updated : item))
          : current,
      );
      toast.success(`Orden #${updated.number} marcada como avisada.`);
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

  async function retire(order: Order) {
    setBusy({ id: order.id, action: 'pickup' });
    setError(null);

    try {
      const updated = await api.changeOrderStatus(order.id, 'RETIRADO');
      setOrders((current) =>
        current ? current.filter((item) => item.id !== updated.id) : current,
      );
      toast.success(`Orden #${updated.number} retirada.`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo marcar la orden como retirada.',
      );
    } finally {
      setBusy(null);
    }
  }

  const count = orders?.length ?? 0;

  return (
    <section className="view">
      <header className="view-head">
        <div>
          <h1>Para retirar</h1>
          <p className="view-sub">
            {orders
              ? count === 0
                ? days === 0
                  ? 'No hay órdenes listas para retirar'
                  : `Ninguna orden lleva ${days} días esperando`
                : days === 0
                  ? `${count} ${count === 1 ? 'orden lista' : 'órdenes listas'} para retirar`
                  : `${count} ${count === 1 ? 'orden lleva' : 'órdenes llevan'} ${days} días o más en el mostrador`
              : 'Revisando el mostrador…'}
          </p>
        </div>
        <div className="view-actions">
          <button
            type="button"
            className="icon-btn icon-btn--bordered"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Actualizar órdenes para retirar"
            title="Actualizar"
          >
            <IconRefresh size={18} />
          </button>
        </div>
      </header>

      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Días de espera">
          {DAY_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              className="segment"
              data-active={days === option}
              onClick={() => setDays(option)}
            >
              {option === 0 ? 'Todas' : `${option} días`}
            </button>
          ))}
        </div>
        <span className="toolbar-note">
          {days === 0
            ? 'Todas las órdenes en estado listo, esperando retiro.'
            : `Órdenes figurando como listas hace al menos ${days} días.`}
        </span>
      </div>

      {error ? (
        <div className="banner" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="btn btn--small"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Reintentar
          </button>
        </div>
      ) : null}

      {!orders && !error ? (
        <div className="pickup-grid">
          {[0, 1].map((index) => (
            <div className="pickup-card pickup-card--skeleton" key={index} />
          ))}
        </div>
      ) : null}

      {orders && orders.length === 0 ? (
        <div className="empty empty--page">
          <span className="empty-icon">
            <IconClock size={24} />
          </span>
          <h2>Nadie está esperando</h2>
          <p>
            {days === 0
              ? 'No hay órdenes en estado listo. Cuando una pase a listo, aparece acá hasta que se retire.'
              : `Ninguna orden pasó a listo hace ${days} días o más sin retirar. Probá con otro umbral o volvé más adelante.`}
          </p>
        </div>
      ) : null}

      {orders && orders.length > 0 ? (
        <div className="pickup-grid">
          {orders.map((order) => {
            const waiting = order.readyAt ? daysSince(order.readyAt) : 0;
            const isBusy = busy?.id === order.id;

            return (
              <article className="pickup-card" key={order.id}>
                <header>
                  <span className="pickup-id">
                    <span className="pickup-number">#{order.number}</span>
                    {order.notifiedAt ? (
                      <span className="tag">Avisada</span>
                    ) : (
                      <span className="tag tag--accent">Sin avisar</span>
                    )}
                  </span>
                  <span className="pickup-days" data-long={waiting >= 7}>
                    <strong>{waiting}</strong>
                    días en el mostrador
                  </span>
                </header>

                <div className="pickup-body">
                  <h2>{order.customer.name}</h2>
                  <p className="pickup-meta">
                    <a href={`tel:${order.customer.phone}`}>
                      {formatPhone(order.customer.phone)}
                    </a>
                    {order.readyAt ? (
                      <span>Lista desde el {formatDate(order.readyAt)}</span>
                    ) : null}
                  </p>
                  <p className="pickup-desc">{order.description}</p>
                </div>

                <dl className="pickup-money">
                  <div>
                    <dt>Precio</dt>
                    <dd>{formatMoney(order.price)}</dd>
                  </div>
                  <div>
                    <dt>Saldo</dt>
                    <dd>{formatMoney(order.price - order.deposit)}</dd>
                  </div>
                </dl>

                <div className="pickup-actions">
                  <button
                    type="button"
                    className="btn btn--small"
                    onClick={() => void notify(order)}
                    disabled={busy !== null}
                    aria-label={`Avisar por WhatsApp a ${order.customer.name}`}
                  >
                    <IconWhatsApp size={16} />
                    {isBusy && busy?.action === 'notify'
                      ? 'Avisando…'
                      : order.notifiedAt
                        ? 'Volver a avisar'
                        : 'Avisar'}
                  </button>
                  <button
                    type="button"
                    className="btn btn--small btn--primary"
                    onClick={() => void retire(order)}
                    disabled={busy !== null}
                    aria-label={`Marcar retirada la orden #${order.number}`}
                  >
                    {isBusy && busy?.action === 'pickup'
                      ? 'Guardando…'
                      : 'Marcar retirado'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
