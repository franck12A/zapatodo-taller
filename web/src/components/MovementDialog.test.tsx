import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { api } from '../api';
import type { MovementResult, Supply } from '../types';
import { MovementDialog } from './MovementDialog';

vi.mock('../api', () => ({
  api: {
    registerMovement: vi.fn(),
  },
}));

const SUPPLY: Supply = {
  id: 'sup-1',
  name: 'Hilo negro',
  unit: 'u',
  stock: '3.00',
  minStock: '1.00',
  active: true,
};

const RESULT: MovementResult = {
  supply: { ...SUPPLY, stock: '1.00' },
  movement: {
    id: 'mov-1',
    supplyId: 'sup-1',
    type: 'SALIDA',
    quantity: '2.00',
    note: null,
    orderId: null,
    createdAt: '2026-12-04T12:00:00.000Z',
  },
};

describe('MovementDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.registerMovement).mockResolvedValue(RESULT);
  });

  it('no deja sacar más stock del que hay y no llama a la API', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();

    render(
      <MovementDialog supply={SUPPLY} onClose={vi.fn()} onDone={onDone} />,
    );

    await user.click(screen.getByRole('button', { name: 'Salida' }));
    await user.type(screen.getByRole('spinbutton'), '5');
    await user.click(
      screen.getByRole('button', { name: 'Registrar movimiento' }),
    );

    expect(screen.getByRole('alert')).toHaveTextContent('No alcanza el stock');
    expect(api.registerMovement).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('registra una salida válida con la cantidad pedida', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();

    render(
      <MovementDialog supply={SUPPLY} onClose={vi.fn()} onDone={onDone} />,
    );

    await user.click(screen.getByRole('button', { name: 'Salida' }));
    await user.type(screen.getByRole('spinbutton'), '2');
    await user.click(
      screen.getByRole('button', { name: 'Registrar movimiento' }),
    );

    await waitFor(() =>
      expect(api.registerMovement).toHaveBeenCalledWith('sup-1', {
        type: 'SALIDA',
        quantity: 2,
        stock: undefined,
        note: undefined,
      }),
    );
    expect(onDone).toHaveBeenCalledWith(RESULT);
  });

  it('un ajuste manda el stock final, no la cantidad', async () => {
    const user = userEvent.setup();

    render(
      <MovementDialog supply={SUPPLY} onClose={vi.fn()} onDone={vi.fn()} />,
    );

    await user.click(screen.getByRole('button', { name: 'Ajuste' }));

    const stockInput = screen.getByLabelText(/Stock final/);
    await user.clear(stockInput);
    await user.type(stockInput, '0');
    await user.click(
      screen.getByRole('button', { name: 'Registrar movimiento' }),
    );

    await waitFor(() =>
      expect(api.registerMovement).toHaveBeenCalledWith('sup-1', {
        type: 'AJUSTE',
        quantity: undefined,
        stock: 0,
        note: undefined,
      }),
    );
  });
});
