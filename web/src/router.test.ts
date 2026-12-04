import { describe, expect, it } from 'vitest';

import { VIEW_PATHS, viewForPath } from './router';

describe('viewForPath', () => {
  it('mapea cada URL a su vista', () => {
    expect(viewForPath('/ordenes')).toBe('orders');
    expect(viewForPath('/para-retirar')).toBe('ready');
    expect(viewForPath('/insumos')).toBe('supplies');
    expect(viewForPath('/stock-bajo')).toBe('lowStock');
  });

  it('tolera la barra final', () => {
    expect(viewForPath('/insumos/')).toBe('supplies');
    expect(viewForPath('/stock-bajo///')).toBe('lowStock');
  });

  it('cae en órdenes con la raíz o una ruta desconocida', () => {
    expect(viewForPath('/')).toBe('orders');
    expect(viewForPath('/lo-que-sea')).toBe('orders');
    expect(viewForPath('/ordenes/12')).toBe('orders');
  });

  it('todas las rutas son distintas y empiezan con barra', () => {
    const paths = Object.values(VIEW_PATHS);

    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.every((path) => path.startsWith('/'))).toBe(true);
  });
});
