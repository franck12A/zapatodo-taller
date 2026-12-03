import { useCallback, useEffect, useState } from 'react';

import { api, onUnauthorized, setToken } from './api';
import { Login } from './components/Login';
import { OrdersView } from './components/OrdersView';
import { ReadyPendingView } from './components/ReadyPendingView';
import { SuppliesView } from './components/SuppliesView';
import { LowStockView } from './components/LowStockView';
import {
  IconAlert,
  IconBox,
  IconClock,
  IconLogout,
  IconOrders,
} from './components/Icons';
import type { Session } from './types';

const SESSION_KEY = 'zapatodo.session';

type View = 'orders' | 'ready' | 'supplies' | 'low-stock';

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);

    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<Session>;

    return typeof parsed.token === 'string' && typeof parsed.email === 'string'
      ? { token: parsed.token, email: parsed.email }
      : null;
  } catch {
    return null;
  }
}

/**
 * Guarda o borra la sesión y deja el token listo antes de que las vistas
 * monten: si se seteara en un efecto del padre, la primera request de la
 * vista hija saldría sin Authorization.
 */
function applySession(next: Session | null): void {
  setToken(next?.token ?? null);

  if (next) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

const NAV: { id: View; label: string; icon: typeof IconOrders }[] = [
  { id: 'orders', label: 'Órdenes', icon: IconOrders },
  { id: 'ready', label: 'Para retirar', icon: IconClock },
  { id: 'supplies', label: 'Insumos', icon: IconBox },
  { id: 'low-stock', label: 'Stock bajo', icon: IconAlert },
];

export default function App() {
  const [session, setSession] = useState<Session | null>(() => {
    const stored = readSession();
    setToken(stored?.token ?? null);

    return stored;
  });
  const [view, setView] = useState<View>('orders');
  const [expired, setExpired] = useState(false);
  const [lowStockCount, setLowStockCount] = useState<number | null>(null);
  const [stockVersion, setStockVersion] = useState(0);

  useEffect(() => {
    onUnauthorized(() => {
      applySession(null);
      setExpired(true);
      setSession(null);
    });
  }, []);

  useEffect(() => {
    if (!session) {
      setLowStockCount(null);
      return;
    }

    let active = true;

    api
      .listLowStock()
      .then((supplies) => {
        if (active) setLowStockCount(supplies.length);
      })
      .catch(() => {
        // El contador es informativo: si falla, la vista muestra su error.
      });

    return () => {
      active = false;
    };
  }, [session, stockVersion]);

  const handleLogin = useCallback((next: Session) => {
    applySession(next);
    setExpired(false);
    setSession(next);
  }, []);

  const handleLogout = useCallback(() => {
    applySession(null);
    setExpired(false);
    setSession(null);
  }, []);

  const refreshStock = useCallback(() => {
    setStockVersion((version) => version + 1);
  }, []);

  if (!session) {
    return (
      <Login
        onLogin={handleLogin}
        notice={
          expired ? 'Tu sesión venció. Entrá de nuevo.' : undefined
        }
      />
    );
  }

  return (
    <div className="app">
      <aside className="rail">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            Z
          </span>
          <span className="brand-text">
            <strong>Zapatodo</strong>
            <span>Taller de calzado</span>
          </span>
        </div>

        <nav className="rail-nav" aria-label="Secciones">
          {NAV.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                className="nav-item"
                data-active={view === item.id}
                onClick={() => setView(item.id)}
                aria-current={view === item.id ? 'page' : undefined}
              >
                <Icon size={19} />
                <span>{item.label}</span>
                {item.id === 'low-stock' && lowStockCount ? (
                  <span className="nav-count" aria-label={`${lowStockCount} insumos`}>
                    {lowStockCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="rail-foot">
          <span className="rail-user" title={session.email}>
            {session.email}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={handleLogout}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <IconLogout size={18} />
          </button>
        </div>
      </aside>

      <header className="mobile-bar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            Z
          </span>
          <span className="brand-text">
            <strong>Zapatodo</strong>
          </span>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={handleLogout}
          aria-label="Cerrar sesión"
        >
          <IconLogout size={18} />
        </button>
      </header>

      <main className="main">
        {view === 'orders' ? <OrdersView /> : null}
        {view === 'ready' ? <ReadyPendingView /> : null}
        {view === 'supplies' ? (
          <SuppliesView onStockChange={refreshStock} />
        ) : null}
        {view === 'low-stock' ? (
          <LowStockView onStockChange={refreshStock} />
        ) : null}
      </main>

      <nav className="mobile-nav" aria-label="Secciones">
        {NAV.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              className="mobile-nav-item"
              data-active={view === item.id}
              onClick={() => setView(item.id)}
              aria-current={view === item.id ? 'page' : undefined}
            >
              <Icon size={20} />
              <span>{item.label}</span>
              {item.id === 'low-stock' && lowStockCount ? (
                <span className="nav-count">{lowStockCount}</span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
