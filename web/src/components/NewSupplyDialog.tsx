import { useState, type FormEvent } from 'react';

import { api } from '../api';
import type { Supply } from '../types';
import { Modal } from './Overlays';

interface NewSupplyDialogProps {
  onClose: () => void;
  onCreated: (supply: Supply) => void;
}

export function NewSupplyDialog({ onClose, onCreated }: NewSupplyDialogProps) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('u');
  const [stock, setStock] = useState('');
  const [minStock, setMinStock] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Falta el nombre del insumo.');
      return;
    }

    if (!unit.trim()) {
      setError('Falta la unidad (m, ml, u, kg…).');
      return;
    }

    const initialStock = stock.trim() ? Number(stock) : 0;
    const minimum = minStock.trim() ? Number(minStock) : 0;

    if (!Number.isFinite(initialStock) || initialStock < 0) {
      setError('El stock inicial tiene que ser 0 o más.');
      return;
    }

    if (!Number.isFinite(minimum) || minimum < 0) {
      setError('El mínimo tiene que ser 0 o más.');
      return;
    }

    setBusy(true);

    try {
      const created = await api.createSupply({
        name: name.trim(),
        unit: unit.trim(),
        stock: initialStock || undefined,
        minStock: minimum || undefined,
      });

      onCreated(created);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo crear el insumo.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Nuevo insumo"
      subtitle="Queda disponible para movimientos y alertas."
      onClose={onClose}
      footer={
        <div className="panel-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button
            type="submit"
            form="new-supply-form"
            className="btn btn--primary"
            disabled={busy}
          >
            {busy ? 'Creando…' : 'Crear insumo'}
          </button>
        </div>
      }
    >
      <form id="new-supply-form" className="form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>Nombre</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ej.: Suela de goma N°38"
            autoFocus
          />
        </label>

        <label className="field">
          <span>Unidad</span>
          <input
            value={unit}
            onChange={(event) => setUnit(event.target.value)}
            placeholder="u, m, ml, kg"
            list="supply-units"
            maxLength={10}
          />
          <datalist id="supply-units">
            <option value="u" />
            <option value="m" />
            <option value="ml" />
            <option value="kg" />
            <option value="par" />
          </datalist>
        </label>

        <div className="form-row">
          <label className="field">
            <span>Stock inicial</span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              placeholder="0"
            />
          </label>

          <label className="field">
            <span>Mínimo para alerta</span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={minStock}
              onChange={(event) => setMinStock(event.target.value)}
              placeholder="0"
            />
          </label>
        </div>

        <p className="field-hint">
          Si arranca con stock, queda registrado como una entrada.
        </p>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
