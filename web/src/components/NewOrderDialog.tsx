import { useState, type FormEvent } from 'react';

import { api } from '../api';
import type { Order } from '../types';
import { Modal } from './Overlays';

interface NewOrderDialogProps {
  onClose: () => void;
  onCreated: (order: Order) => void;
}

interface FormState {
  name: string;
  phone: string;
  description: string;
  price: string;
  deposit: string;
  estimatedDate: string;
}

const EMPTY: FormState = {
  name: '',
  phone: '',
  description: '',
  price: '',
  deposit: '',
  estimatedDate: '',
};

export function NewOrderDialog({ onClose, onCreated }: NewOrderDialogProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function update(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const price = Number(form.price);
    const deposit = form.deposit.trim() ? Number(form.deposit) : 0;

    if (!form.name.trim()) {
      setError('Falta el nombre del cliente.');
      return;
    }

    if (form.phone.replace(/\D/g, '').length < 8) {
      setError('El teléfono tiene que tener al menos 8 dígitos.');
      return;
    }

    if (!form.description.trim()) {
      setError('Contá qué hay que arreglar.');
      return;
    }

    if (!Number.isInteger(price) || price < 0) {
      setError('El precio va en pesos enteros.');
      return;
    }

    if (!Number.isInteger(deposit) || deposit < 0) {
      setError('La seña va en pesos enteros.');
      return;
    }

    if (deposit > price) {
      setError('La seña no puede ser mayor que el precio.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const created = await api.createOrder({
        customer: { name: form.name.trim(), phone: form.phone.trim() },
        description: form.description.trim(),
        price,
        deposit: deposit || undefined,
        estimatedDate: form.estimatedDate || undefined,
      });

      onCreated(created);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'No se pudo crear la orden.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Nueva orden"
      subtitle="Los datos mínimos para recibir el par."
      onClose={onClose}
      footer={
        <div className="panel-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button
            type="submit"
            form="new-order-form"
            className="btn btn--primary"
            disabled={busy}
          >
            {busy ? 'Creando…' : 'Crear orden'}
          </button>
        </div>
      }
    >
      <form id="new-order-form" className="form" onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <label className="field">
            <span>Cliente</span>
            <input
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              placeholder="Nombre y apellido"
              autoComplete="off"
              autoFocus
            />
          </label>

          <label className="field">
            <span>Teléfono</span>
            <input
              value={form.phone}
              onChange={(event) => update('phone', event.target.value)}
              placeholder="351 400 1001"
              inputMode="tel"
              autoComplete="off"
            />
          </label>
        </div>

        <label className="field">
          <span>Qué hay que arreglar</span>
          <textarea
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            placeholder="Ej.: zapatillas con la suela despegada en ambos pies"
            rows={3}
            maxLength={500}
          />
        </label>

        <div className="form-row">
          <label className="field">
            <span>Precio (pesos)</span>
            <input
              type="number"
              min={0}
              step={1}
              value={form.price}
              onChange={(event) => update('price', event.target.value)}
              placeholder="32000"
            />
          </label>

          <label className="field">
            <span>Seña (opcional)</span>
            <input
              type="number"
              min={0}
              step={1}
              value={form.deposit}
              onChange={(event) => update('deposit', event.target.value)}
              placeholder="0"
            />
          </label>
        </div>

        <label className="field">
          <span>Fecha estimada de entrega</span>
          <input
            type="date"
            value={form.estimatedDate}
            onChange={(event) => update('estimatedDate', event.target.value)}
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
