import type {
  LoginResponse,
  MovementInput,
  MovementResult,
  NewOrderInput,
  NewSupplyInput,
  Order,
  OrdersPage,
  OrderStatus,
  StockMovement,
  Supply,
} from './types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let token: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setToken(value: string | null): void {
  token = value;
}

export function onUnauthorized(handler: () => void): void {
  unauthorizedHandler = handler;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    const message = (body as { message?: unknown }).message;

    if (Array.isArray(message)) {
      return message.join(' ');
    }

    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  } catch {
    // El cuerpo no era JSON: se usa el texto genérico de abajo.
  }

  if (response.status === 429) {
    return 'Demasiados intentos. Esperá un minuto y volvé a probar.';
  }

  return `La operación falló (${response.status}).`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);

  if (init.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor. Revisá que la API esté corriendo.',
      0,
    );
  }

  if (response.status === 401) {
    // Un 401 en el login son credenciales inválidas, no una sesión vencida.
    if (!token) {
      throw new ApiError(await readErrorMessage(response), 401);
    }

    unauthorizedHandler?.();
    throw new ApiError('Tu sesión venció. Entrá de nuevo.', 401);
  }

  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response), response.status);
  }

  return (await response.json()) as T;
}

export const api = {
  login(email: string, password: string): Promise<LoginResponse> {
    return request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  listOrders(params: {
    status?: OrderStatus;
    q?: string;
    page?: number;
  }): Promise<OrdersPage> {
    const search = new URLSearchParams();

    if (params.status) search.set('status', params.status);
    if (params.q?.trim()) search.set('q', params.q.trim());
    if (params.page && params.page > 1) search.set('page', String(params.page));

    const query = search.toString();

    return request<OrdersPage>(`/orders${query ? `?${query}` : ''}`);
  },

  listReadyPending(days: number): Promise<Order[]> {
    return request<Order[]>(`/orders/ready-pending?days=${days}`);
  },

  createOrder(input: NewOrderInput): Promise<Order> {
    return request<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  changeOrderStatus(id: string, to: OrderStatus): Promise<Order> {
    return request<Order>(`/orders/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ to }),
    });
  },

  markOrderNotified(id: string): Promise<Order> {
    return request<Order>(`/orders/${id}/notified`, { method: 'POST' });
  },

  listSupplies(includeInactive = false): Promise<Supply[]> {
    return request<Supply[]>(
      `/supplies${includeInactive ? '' : '?active=true'}`,
    );
  },

  listLowStock(): Promise<Supply[]> {
    return request<Supply[]>('/supplies/low-stock');
  },

  createSupply(input: NewSupplyInput): Promise<Supply> {
    return request<Supply>('/supplies', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateSupply(
    id: string,
    input: { active?: boolean; minStock?: number },
  ): Promise<Supply> {
    return request<Supply>(`/supplies/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  async listMovements(supplyId: string): Promise<StockMovement[]> {
    // El historial viene paginado; la ficha del insumo muestra la última página.
    const page = await request<{ data: StockMovement[] }>(
      `/supplies/${supplyId}/movements`,
    );

    return page.data;
  },

  registerMovement(
    supplyId: string,
    input: MovementInput,
  ): Promise<MovementResult> {
    return request<MovementResult>(`/supplies/${supplyId}/movements`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
};
