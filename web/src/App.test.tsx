import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { api } from './api';
import App from './App';
import { ToastProvider } from './components/Toast';

vi.mock('./api', () => ({
  api: {
    login: vi.fn(),
    listOrders: vi.fn(),
    listReadyPending: vi.fn(),
    createOrder: vi.fn(),
    changeOrderStatus: vi.fn(),
    markOrderNotified: vi.fn(),
    listSupplies: vi.fn(),
    listLowStock: vi.fn(),
    createSupply: vi.fn(),
    updateSupply: vi.fn(),
    listMovements: vi.fn(),
    registerMovement: vi.fn(),
  },
  setToken: vi.fn(),
  onUnauthorized: vi.fn(),
}));

const EMPTY_PAGE = {
  data: [],
  meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
};

function renderApp() {
  return render(
    <ToastProvider>
      <App />
    </ToastProvider>,
  );
}

function signIn(): void {
  localStorage.setItem(
    'zapatodo.session',
    JSON.stringify({ token: 'jwt', email: 'taller@test.local' }),
  );
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.clearAllMocks();

    vi.mocked(api.listOrders).mockResolvedValue(EMPTY_PAGE);
    vi.mocked(api.listLowStock).mockResolvedValue([]);
    vi.mocked(api.listSupplies).mockResolvedValue([]);
    vi.mocked(api.listReadyPending).mockResolvedValue([]);
  });

  it('sin sesión muestra el login y no las vistas', () => {
    renderApp();

    expect(
      screen.getByRole('heading', { name: 'Entrá al taller' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Insumos' })).toBeNull();
  });

  it('con sesión abre órdenes y deja la URL canónica', async () => {
    signIn();
    renderApp();

    expect(
      await screen.findByRole('heading', { name: 'Órdenes' }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/ordenes');
    expect(api.listOrders).toHaveBeenCalled();
  });

  it('navega con links reales y cambia la URL', async () => {
    const user = userEvent.setup();
    signIn();
    renderApp();

    await screen.findByRole('heading', { name: 'Órdenes' });

    const [insumosLink] = screen.getAllByRole('link', { name: 'Insumos' });
    await user.click(insumosLink);

    expect(
      await screen.findByRole('heading', { name: 'Insumos' }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/insumos');
  });

  it('respeta un deep link: /stock-bajo abre esa vista', async () => {
    window.history.replaceState(null, '', '/stock-bajo');
    signIn();
    renderApp();

    expect(
      await screen.findByRole('heading', { name: 'Stock bajo' }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/stock-bajo');
  });

  it('una ruta desconocida redirige a órdenes', async () => {
    window.history.replaceState(null, '', '/cualquier-cosa');
    signIn();
    renderApp();

    expect(
      await screen.findByRole('heading', { name: 'Órdenes' }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/ordenes');
  });
});
