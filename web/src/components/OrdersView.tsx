import { useEffect, useState } from 'react';

import { api } from '../api';
import {
  STATUS_LABEL,
  STATUS_ORDER,
  formatDate,
  formatMoney,
} from '../format';
import type { Order, OrderStatus, OrdersPage } from '../types';
import {
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconPlus,
  IconRefresh,
  IconSearch,
} from './Icons';
import { NewOrderDialog } from './NewOrderDialog';
import { OrderDrawer } from './OrderDrawer';
import { StatusPill } from './StatusPill';
import { useToast } from './Toast';

type StatusFilter = OrderStatus | 'TODAS';

function messageOf(cause: unknown): string {
  return cause instanceof Error
    ? cause.message
    : 'No se pudieron cargar las órdenes.';
}

export function OrdersView() {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('TODAS');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<OrdersPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState<Order | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query), 280);

    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    api
      .listOrders({
        status: status === 'TODAS' ? undefined : status,
        q: search,
        page,
      })
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(messageOf(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [status, search, page, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const handleChanged = (updated: Order) => {
    setSelected(updated);
    reload();
  };

  const handleCreated = (created: Order) => {
    setCreating(false);
    setStatus('TODAS');
    setPage(1);
    setSelected(created);
    toast.success(`Orden #${created.number} creada.`);
    reload();
  };

  const orders = result?.data ?? [];
  const total = result?.meta.total ?? 0;
  const totalPages = result?.meta.totalPages ?? 0;

  return (
    <section className="view">
      <header className="view-head">
        <div>
          <h1>Órdenes</h1>
          <p className="view-sub">
            {result
              ? `${total} ${total === 1 ? 'orden' : 'órdenes'} en el sistema`
              : 'Cargando el taller…'}
          </p>
        </div>
        <div className="view-actions">
          <button
            type="button"
            className="icon-btn icon-btn--bordered"
            onClick={reload}
            aria-label="Actualizar órdenes"
            title="Actualizar"
          >
            <IconRefresh size={18} />
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setCreating(true)}
          >
            <IconPlus size={17} />
            Nueva orden
          </button>
        </div>
      </header>

      <div className="toolbar">
        <label className="search">
          <IconSearch size={18} />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Nombre, teléfono o #orden"
            aria-label="Buscar órdenes"
          />
          {query ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => {
                setQuery('');
                setPage(1);
              }}
              aria-label="Limpiar búsqueda"
            >
              <IconClose size={13} />
            </button>
          ) : null}
        </label>

        <div className="segmented" role="group" aria-label="Filtrar por estado">
          {(['TODAS', ...STATUS_ORDER] as const).map((value) => (
            <button
              key={value}
              type="button"
              className="segment"
              data-active={status === value}
              onClick={() => {
                setStatus(value);
                setPage(1);
              }}
            >
              {value === 'TODAS' ? 'Todas' : STATUS_LABEL[value]}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="banner" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn--small" onClick={reload}>
            Reintentar
          </button>
        </div>
      ) : null}

      <div className="list-card" aria-busy={loading}>
        {loading && !result ? (
          <div className="skeletons">
            {[0, 1, 2, 3].map((index) => (
              <div className="skeleton-row" key={index} />
            ))}
          </div>
        ) : null}

        {!loading && orders.length === 0 && !error ? (
          <div className="empty">
            <span className="empty-icon">
              <IconSearch size={22} />
            </span>
            <h2>No hay órdenes con ese filtro</h2>
            <p>
              Probá con otro estado o cargá la primera orden del día.
            </p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setCreating(true)}
            >
              <IconPlus size={17} />
              Nueva orden
            </button>
          </div>
        ) : null}

        {orders.map((order) => (
          <button
            key={order.id}
            type="button"
            className="order-row"
            onClick={() => setSelected(order)}
          >
            <span className="order-num">
              #{order.number}
              {order.status === 'LISTO' && !order.notifiedAt ? (
                <span
                  className="notice-dot"
                  role="img"
                  aria-label="Lista para avisar al cliente"
                />
              ) : null}
            </span>
            <span className="order-body">
              <span className="order-customer">{order.customer.name}</span>
              <span className="order-desc">{order.description}</span>
            </span>
            <span className="order-side">
              <span className="order-amount">{formatMoney(order.price)}</span>
              <span className="order-date">
                {formatDate(order.createdAt)}
              </span>
            </span>
            <StatusPill status={order.status} />
            <IconChevronRight size={18} className="order-go" />
          </button>
        ))}
      </div>

      {totalPages > 1 ? (
        <nav className="pagination" aria-label="Páginas">
          <button
            type="button"
            className="btn btn--small"
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={page <= 1}
          >
            <IconChevronLeft size={16} />
            Anterior
          </button>
          <span>
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            className="btn btn--small"
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            disabled={page >= totalPages}
          >
            Siguiente
            <IconChevronRight size={16} />
          </button>
        </nav>
      ) : null}

      {creating ? (
        <NewOrderDialog
          onClose={() => setCreating(false)}
          onCreated={handleCreated}
        />
      ) : null}

      {selected ? (
        <OrderDrawer
          order={selected}
          onClose={() => setSelected(null)}
          onChanged={handleChanged}
        />
      ) : null}
    </section>
  );
}
