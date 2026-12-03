import { useCallback, useEffect, useState } from 'react';

import { onUnauthorized, setToken } from './api';
import { Login } from './components/Login';
import { OrdersView } from './components/OrdersView';
import { IconLogout, IconOrders } from './components/Icons';
import type { Session } from './types';

const SESSION_KEY = 'zapatodo.session';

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

export default function App() {
  const [session, setSession] = useState<Session | null>(readSession);

  useEffect(() => {
    setToken(session?.token ?? null);
  }, [session]);

  useEffect(() => {
    onUnauthorized(() => {
      localStorage.removeItem(SESSION_KEY);
      setSession(null);
    });
  }, []);

  const handleLogin = useCallback((next: Session) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, []);

  if (!session) {
    return <Login onLogin={handleLogin} />;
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
          <button
            type="button"
            className="nav-item"
            data-active="true"
            aria-current="page"
          >
            <IconOrders size={19} />
            <span>Órdenes</span>
          </button>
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
        <OrdersView />
      </main>
    </div>
  );
}
