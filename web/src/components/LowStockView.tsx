import { useEffect, useState } from 'react';

import { api } from '../api';
import { formatQuantity } from '../format';
import type { MovementResult, Supply } from '../types';
import { IconCheck, IconRefresh } from './Icons';
import { MovementDialog } from './MovementDialog';
import { useToast } from './Toast';

interface LowStockViewProps {
  onStockChange: () => void;
}

function missingAmount(supply: Supply): number {
  return Math.max(Number(supply.minStock) - Number(supply.stock), 0);
}

export function LowStockView({ onStockChange }: LowStockViewProps) {
  const toast = useToast();
  const [supplies, setSupplies] = useState<Supply[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [target, setTarget] = useState<Supply | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);

    api
      .listLowStock()
      .then((data) => {
        if (active) setSupplies(data);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'No se pudo cargar la alerta de stock.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  function handleDone(result: MovementResult) {
    setTarget(null);
    toast.success(
      `Stock de ${result.supply.name}: ${formatQuantity(result.supply.stock)} ${result.supply.unit}.`,
    );
    onStockChange();
    reload();
  }

  return (
    <section className="view">
      <header className="view-head">
        <div>
          <h1>Stock bajo</h1>
          <p className="view-sub">
            {supplies
              ? supplies.length === 0
                ? 'Todo el stock está por encima del mínimo'
                : `${supplies.length} ${supplies.length === 1 ? 'insumo necesita' : 'insumos necesitan'} reposición`
              : 'Revisando el depósito…'}
          </p>
        </div>
        <div className="view-actions">
          <button
            type="button"
            className="icon-btn icon-btn--bordered"
            onClick={reload}
            aria-label="Actualizar alertas"
            title="Actualizar"
          >
            <IconRefresh size={18} />
          </button>
        </div>
      </header>

      {error ? (
        <div className="banner" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn--small" onClick={reload}>
            Reintentar
          </button>
        </div>
      ) : null}

      {!supplies && !error ? (
        <div className="stock-grid">
          {[0, 1, 2].map((index) => (
            <div className="stock-card stock-card--skeleton" key={index} />
          ))}
        </div>
      ) : null}

      {supplies && supplies.length === 0 ? (
        <div className="empty empty--page">
          <span className="empty-icon empty-icon--ok">
            <IconCheck size={24} />
          </span>
          <h2>Todo repuesto</h2>
          <p>
            Ningún insumo activo está en el mínimo. La alerta se dispara cuando
            el stock queda igual o por debajo.
          </p>
        </div>
      ) : null}

      {supplies && supplies.length > 0 ? (
        <div className="stock-grid">
          {supplies.map((supply) => {
            const missing = missingAmount(supply);
            const minimum = Number(supply.minStock);
            const ratio =
              minimum > 0
                ? Math.min(100, (Number(supply.stock) / minimum) * 100)
                : 0;

            return (
              <article className="stock-card" key={supply.id}>
                <header>
                  <h2>{supply.name}</h2>
                  <span className="badge badge--danger">Bajo</span>
                </header>

                <p className="stock-figure">
                  <strong>{formatQuantity(supply.stock)}</strong>
                  <span>{supply.unit}</span>
                </p>

                <p className="stock-min">
                  Mínimo {formatQuantity(supply.minStock)} {supply.unit}
                </p>

                <div
                  className="meter"
                  role="img"
                  aria-label={`${Math.round(ratio)}% del mínimo`}
                >
                  <span
                    style={{ width: ratio > 0 ? `${Math.max(ratio, 3)}%` : 0 }}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn--small btn--block"
                  onClick={() => setTarget(supply)}
                >
                  {missing > 0
                    ? `Reponer ${formatQuantity(missing)} ${supply.unit}`
                    : 'Registrar entrada'}
                </button>
              </article>
            );
          })}
        </div>
      ) : null}

      {target ? (
        <MovementDialog
          supply={target}
          initialType="ENTRADA"
          suggestedQuantity={missingAmount(target) || 1}
          onClose={() => setTarget(null)}
          onDone={handleDone}
        />
      ) : null}
    </section>
  );
}
