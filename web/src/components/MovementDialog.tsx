import { useState, type FormEvent } from 'react';

import { api } from '../api';
import { formatQuantity } from '../format';
import type { MovementResult, MovementType, Supply } from '../types';
import { Modal } from './Overlays';

interface MovementDialogProps {
  supply: Supply;
  initialType?: MovementType;
  suggestedQuantity?: number;
  onClose: () => void;
  onDone: (result: MovementResult) => void;
}

const TYPES: { id: MovementType; label: string; hint: string }[] = [
  { id: 'ENTRADA', label: 'Entrada', hint: 'Suma stock al insumo.' },
  { id: 'SALIDA', label: 'Salida', hint: 'Descuenta stock del insumo.' },
  { id: 'AJUSTE', label: 'Ajuste', hint: 'Fija el stock en un valor final.' },
];

export function MovementDialog({
  supply,
  initialType = 'ENTRADA',
  suggestedQuantity,
  onClose,
  onDone,
}: MovementDialogProps) {
  const [type, setType] = useState<MovementType>(initialType);
  const [quantity, setQuantity] = useState(
    suggestedQuantity !== undefined ? String(suggestedQuantity) : '',
  );
  const [stock, setStock] = useState(supply.stock);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isAdjustment = type === 'AJUSTE';
  const currentStock = Number(supply.stock);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (isAdjustment) {
      const target = Number(stock);

      if (!Number.isFinite(target) || target < 0) {
        setError('El stock final tiene que ser un número mayor o igual a 0.');
        return;
      }
    } else {
      const amount = Number(quantity);

      if (!Number.isFinite(amount) || amount <= 0) {
        setError('La cantidad tiene que ser mayor a 0.');
        return;
      }

      if (type === 'SALIDA' && amount > currentStock) {
        setError(
          `No alcanza el stock: hay ${formatQuantity(supply.stock)} ${supply.unit}.`,
        );
        return;
      }
    }

    setBusy(true);

    try {
      const result = await api.registerMovement(supply.id, {
        type,
        quantity: isAdjustment ? undefined : Number(quantity),
        stock: isAdjustment ? Number(stock) : undefined,
        note: note.trim() || undefined,
      });

      onDone(result);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo registrar el movimiento.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Movimiento de stock"
      subtitle={`${supply.name} · hoy hay ${formatQuantity(supply.stock)} ${supply.unit}`}
      onClose={onClose}
      footer={
        <div className="panel-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button
            type="submit"
            form="movement-form"
            className="btn btn--primary"
            disabled={busy}
          >
            {busy ? 'Registrando…' : 'Registrar movimiento'}
          </button>
        </div>
      }
    >
      <form id="movement-form" className="form" onSubmit={handleSubmit} noValidate>
        <div className="type-tabs" role="group" aria-label="Tipo de movimiento">
          {TYPES.map((item) => (
            <button
              key={item.id}
              type="button"
              className="type-tab"
              data-active={type === item.id}
              onClick={() => {
                setType(item.id);
                setError(null);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <p className="field-hint">
          {TYPES.find((item) => item.id === type)?.hint}
        </p>

        {isAdjustment ? (
          <label className="field">
            <span>Stock final ({supply.unit})</span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              autoFocus
            />
          </label>
        ) : (
          <label className="field">
            <span>Cantidad ({supply.unit})</span>
            <input
              type="number"
              min={0.01}
              step="0.01"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              autoFocus
            />
          </label>
        )}

        <label className="field">
          <span>Nota (opcional)</span>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={
              type === 'SALIDA' ? 'Ej.: consumo en orden #12' : 'Ej.: compra a proveedor'
            }
            maxLength={300}
          />
        </label>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
