import { useEffect, useState } from 'react';

import { api } from '../api';
import { formatQuantity } from '../format';
import type { MovementResult, MovementType, Supply } from '../types';
import {
  IconChevronRight,
  IconClose,
  IconPlus,
  IconRefresh,
  IconSearch,
} from './Icons';
import { MovementDialog } from './MovementDialog';
import { NewSupplyDialog } from './NewSupplyDialog';
import { SupplyDrawer } from './SupplyDrawer';
import { useToast } from './Toast';

interface SuppliesViewProps {
  onStockChange: () => void;
}

export function SuppliesView({ onStockChange }: SuppliesViewProps) {
  const toast = useToast();
  const [supplies, setSupplies] = useState<Supply[] | null>(null);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState<Supply | null>(null);
  const [movement, setMovement] = useState<{
    supply: Supply;
    type: MovementType;
  } | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    setError(null);

    api
      .listSupplies(includeInactive)
      .then((data) => {
        if (active) setSupplies(data);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'No se pudieron cargar los insumos.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [includeInactive, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const search = query.trim().toLowerCase();
  const visible = (supplies ?? []).filter((supply) =>
    search ? supply.name.toLowerCase().includes(search) : true,
  );

  const lowCount = (supplies ?? []).filter(
    (supply) =>
      supply.active && Number(supply.stock) <= Number(supply.minStock),
  ).length;

  function updateSupply(updated: Supply) {
    setSupplies((current) => {
      if (!current) return current;

      // Si el listado está filtrado por activos, el insumo desactivado sale.
      if (!includeInactive && !updated.active) {
        return current.filter((supply) => supply.id !== updated.id);
      }

      return current.map((supply) =>
        supply.id === updated.id ? updated : supply,
      );
    });
    setSelected((current) =>
      current && current.id === updated.id ? updated : current,
    );
  }

  function handleMovementDone(result: MovementResult) {
    setMovement(null);
    updateSupply(result.supply);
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
          <h1>Insumos</h1>
          <p className="view-sub">
            {supplies
              ? `${supplies.length} ${supplies.length === 1 ? 'insumo' : 'insumos'}${lowCount > 0 ? ` · ${lowCount} bajo el mínimo` : ''}`
              : 'Cargando el depósito…'}
          </p>
        </div>
        <div className="view-actions">
          <button
            type="button"
            className="icon-btn icon-btn--bordered"
            onClick={reload}
            aria-label="Actualizar insumos"
            title="Actualizar"
          >
            <IconRefresh size={18} />
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setCreating(true)}
          >
            <IconPlus size={17} />
            Nuevo insumo
          </button>
        </div>
      </header>

      <div className="toolbar">
        <label className="search">
          <IconSearch size={18} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar insumo"
            aria-label="Buscar insumos"
          />
          {query ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
            >
              <IconClose size={13} />
            </button>
          ) : null}
        </label>

        <button
          type="button"
          className="chip"
          data-active={includeInactive}
          onClick={() => setIncludeInactive((value) => !value)}
          aria-pressed={includeInactive}
        >
          Incluir inactivos
        </button>
      </div>

      {error ? (
        <div className="banner" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn--small" onClick={reload}>
            Reintentar
          </button>
        </div>
      ) : null}

      <div className="list-card">
        <div className="table-head" aria-hidden="true">
          <span>Insumo</span>
          <span>Stock</span>
          <span>Mínimo</span>
          <span>Estado</span>
          <span />
        </div>

        {!supplies && !error ? (
          <div className="skeletons">
            {[0, 1, 2, 3].map((index) => (
              <div className="skeleton-row" key={index} />
            ))}
          </div>
        ) : null}

        {supplies && visible.length === 0 && !error ? (
          <div className="empty">
            <span className="empty-icon">
              <IconSearch size={22} />
            </span>
            <h2>No hay insumos para mostrar</h2>
            <p>Ajustá la búsqueda o cargá el primero.</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setCreating(true)}
            >
              <IconPlus size={17} />
              Nuevo insumo
            </button>
          </div>
        ) : null}

        {visible.map((supply) => {
          const isLow =
            supply.active && Number(supply.stock) <= Number(supply.minStock);

          return (
            <div
              key={supply.id}
              className="supply-row"
              onClick={() => setSelected(supply)}
            >
              <button
                type="button"
                className="supply-name"
                onClick={(event) => {
                  event.stopPropagation();
                  setSelected(supply);
                }}
              >
                {supply.name}
                <span className="supply-unit">por {supply.unit}</span>
              </button>

              <span className="supply-stock">
                <strong>{formatQuantity(supply.stock)}</strong>
                <span>{supply.unit}</span>
              </span>

              <span className="supply-min">
                {formatQuantity(supply.minStock)} {supply.unit}
              </span>

              <span className="supply-state">
                {!supply.active ? (
                  <span className="badge">Inactivo</span>
                ) : isLow ? (
                  <span className="badge badge--danger">Bajo</span>
                ) : (
                  <span className="badge badge--ok">En orden</span>
                )}
              </span>

              <span className="supply-actions">
                <button
                  type="button"
                  className="btn btn--small btn--quiet"
                  onClick={(event) => {
                    event.stopPropagation();
                    setMovement({ supply, type: 'ENTRADA' });
                  }}
                >
                  Registrar
                </button>
                <IconChevronRight size={18} className="order-go" />
              </span>
            </div>
          );
        })}
      </div>

      {selected ? (
        <SupplyDrawer
          supply={selected}
          onClose={() => setSelected(null)}
          onChanged={updateSupply}
          onMovement={(type) => {
            setMovement({ supply: selected, type });
            setSelected(null);
          }}
        />
      ) : null}

      {movement ? (
        <MovementDialog
          supply={movement.supply}
          initialType={movement.type}
          onClose={() => setMovement(null)}
          onDone={handleMovementDone}
        />
      ) : null}

      {creating ? (
        <NewSupplyDialog
          onClose={() => setCreating(false)}
          onCreated={(created) => {
            setCreating(false);
            toast.success(`Insumo "${created.name}" creado.`);
            reload();
            onStockChange();
          }}
        />
      ) : null}
    </section>
  );
}
