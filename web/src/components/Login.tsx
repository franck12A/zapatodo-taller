import { useState, type FormEvent } from 'react';

import { api } from '../api';
import type { Session } from '../types';

interface LoginProps {
  onLogin: (session: Session) => void;
  notice?: string;
}

export function Login({ onLogin, notice }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim() || !password) {
      setError('Completá el email y la contraseña.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const response = await api.login(email.trim(), password);
      onLogin({ token: response.accessToken, email: response.user.email });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo entrar. Probá de nuevo.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="login-panel">
        <div className="brand brand--light">
          <span className="brand-mark" aria-hidden="true">
            Z
          </span>
          <span className="brand-text">
            <strong>Zapatodo</strong>
            <span>Taller de calzado</span>
          </span>
        </div>

        <div className="login-pitch">
          <h1>
            Cada par,
            <br />
            en su lugar.
          </h1>
          <p className="login-copy">
            Órdenes, estados e insumos en una sola pantalla. Lo que entra al
            taller y lo que vuelve al cliente, sin planillas sueltas.
          </p>
        </div>

        <ul className="login-facts">
          <li>Estados con historial</li>
          <li>Stock con movimientos</li>
          <li>Aviso de reposición</li>
        </ul>
      </section>

      <section className="login-form-wrap">
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <header>
            <h2>Entrá al taller</h2>
            <p className="muted">
              Usá el email y la contraseña del taller.
            </p>
          </header>

          {notice ? (
            <p className="form-notice" role="status">
              {notice}
            </p>
          ) : null}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="taller@ejemplo.com"
              autoFocus
            />
          </label>

          <label className="field">
            <span>Contraseña</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
          </label>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  );
}
