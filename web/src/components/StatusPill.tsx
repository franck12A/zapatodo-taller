import { STATUS_LABEL } from '../format';
import type { OrderStatus } from '../types';

export function StatusPill({ status }: { status: OrderStatus }) {
  return (
    <span className="pill" data-status={status}>
      <span className="pill-dot" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}
