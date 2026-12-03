import { useEffect, useState } from 'react';

import { api } from '../api';
import { formatDateTime, formatQuantity } from '../format';
import type { MovementType, StockMovement, Supply } from '../types';
import { IconRefresh } from './Icons';
import { Drawer } from './Overlays';
import { useToast } from './Toast';

interface SupplyDrawerProps {
  supply: Supply;
  onClose: () => void;
  onChanged: (supply: Supply) => void;
  onMovement: (type: MovementType) => void;
}

const MOVEMENT_LABEL: Record<MovementType, string> = {
  ENTRADA: 'Entrada',
  SALIDA: 'Salida',
  AJUSTE: 'Ajuste',
};

const MOVEMENT_SIGN: Record<MovementType, string> = {
  ENTRADA: '+',
  SALIDA: '−',
  AJUSTE: '=',
};

export function SupplyDrawer({
  supply,
  onClose,
  onChanged,
  onMovement,
}: SupplyDrawerProps) {
  const toast = useToast();
  const [movements, setMovements] = useState<StockMovement[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    api
      .listMovements(supply.id)
      .then((data) => {
        if (active) setMovements(data);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'No se pudo cargar el historial.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [supply.id]);

  const isLow =
    supply.active && Number(supply.stock) <= Number(supply.minStock);

  async function toggleActive() {
    setBusy(true);
    setError(null);

    try {
      const updated = await api.updateSupply(supply.id, {
        active: !supply.active,
      });
      onChanged(updated);
      toast.success(
        updated.active ? 'Insumo reactivado.' : 'Insumo marcado como inactivo.',
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo actualizar el insumo.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      title={supply.name}
      subtitle={`${formatQuantity(supply.stock)} ${supply.unit} en stock`}
      onClose={onClose}
      footer={
        <div className="panel-actions panel-actions--spread">
          <div className="panel-actions">
            <button
              type="button"
              className="btn btn--small"
              onClick={() => onMovement('ENTRADA')}
            >
              Entrada
            </button>
            <button
              type="button"
              className="btn btn--small"
              onClick={() => onMovement('SALIDA')}
            >
              Salida
            </button>
            <button
              type="button"
              className="btn btn--small"
              onClick={() => onMovement('AJUSTE')}
            >
              Ajuste
            </button>
          </div>
          <button
            type="button"
            className="btn btn--small btn--quiet"
            onClick={() => void toggleActive()}
            disabled={busy}
          >
            {supply.active ? 'Desactivar' : 'Reactivar'}
          </button>
        </div>
      }
    >
      <div className="detail-status">
        {isLow ? (
          <span className="badge badge--danger">Bajo el mínimo</span>
        ) : supply.active ? (
          <span className="badge badge--ok">Stock en orden</span>
        ) : (
          <span className="badge">Inactivo</span>
        )}
        <span className="tag">Unidad: {supply.unit}</span>
      </div>

      <dl className="facts facts--three">
        <div>
          <dt>Stock actual</dt>
          <dd className="fact-strong">{formatQuantity(supply.stock)}</dd>
        </div>
        <div>
          <dt>Mínimo</dt>
          <dd>{formatQuantity(supply.minStock)}</dd>
        </div>
        <div>
          <dt>Alerta</dt>
          <dd>{isLow ? 'Activa' : '—'}</dd>
        </div>
      </dl>

      <section className="detail-block">
        <h3>Movimientos</h3>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        {!movements && !error ? (
          <div className="skeletons">
            <div className="skeleton-row" />
            <div className="skeleton-row" />
          </div>
        ) : null}

        {movements && movements.length === 0 ? (
          <div className="empty empty--inline">
            <span className="empty-icon">
              <IconRefresh size={18} />
            </span>
            <p>Todavía no hay movimientos de este insumo.</p>
          </div>
        ) : null}

        {movements && movements.length > 0 ? (
          <ul className="movements">
            {movements.map((movement) => (
              <li key={movement.id} data-type={movement.type}>
                <span className="movement-type">
                  {MOVEMENT_LABEL[movement.type]}
                </span>
                <span className="movement-qty">
                  {MOVEMENT_SIGN[movement.type]}
                  {formatQuantity(movement.quantity)} {supply.unit}
                </span>
                <span className="movement-date">
                  {formatDateTime(movement.createdAt)}
                </span>
                {movement.note ? (
                  <span className="movement-note">{movement.note}</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </Drawer>
  );
}
