import { useSyncExternalStore } from 'react';

export type ViewId = 'orders' | 'ready' | 'supplies' | 'lowStock';

/**
 * URL de cada vista. Son reales (History API): sobreviven a un refresh, se
 * pueden compartir y entran en el historial del navegador.
 */
export const VIEW_PATHS: Record<ViewId, string> = {
  orders: '/ordenes',
  ready: '/para-retirar',
  supplies: '/insumos',
  lowStock: '/stock-bajo',
};

const DEFAULT_VIEW: ViewId = 'orders';

function normalize(pathname: string): string {
  const withoutTrailingSlash = pathname.replace(/\/+$/, '');

  return withoutTrailingSlash === '' ? '/' : withoutTrailingSlash;
}

const VIEW_BY_PATH = new Map<string, ViewId>(
  Object.entries(VIEW_PATHS).map(([view, path]) => [path, view as ViewId]),
);

/** Vista de una ruta; cualquier ruta desconocida cae en órdenes. */
export function viewForPath(pathname: string): ViewId {
  return VIEW_BY_PATH.get(normalize(pathname)) ?? DEFAULT_VIEW;
}

const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('popstate', listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('popstate', listener);
  };
}

function snapshot(): string {
  return normalize(window.location.pathname);
}

/** Ruta actual; se actualiza al navegar y con atrás/adelante. */
export function usePath(): string {
  return useSyncExternalStore(subscribe, snapshot, () => VIEW_PATHS.orders);
}

export function navigate(path: string): void {
  if (snapshot() === normalize(path)) {
    return;
  }

  window.history.pushState(null, '', path);
  emit();
}

/** Reemplaza la URL sin sumar una entrada al historial. */
export function replacePath(path: string): void {
  if (snapshot() === normalize(path)) {
    return;
  }

  window.history.replaceState(null, '', path);
  emit();
}
