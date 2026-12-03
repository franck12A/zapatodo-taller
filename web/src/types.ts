export type OrderStatus =
  | 'RECIBIDO'
  | 'EN_TRABAJO'
  | 'LISTO'
  | 'RETIRADO'
  | 'CANCELADO';

export type MovementType = 'ENTRADA' | 'SALIDA' | 'AJUSTE';

export interface OrderStatusLog {
  id: string;
  from: OrderStatus | null;
  to: OrderStatus;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
}

export interface RepairType {
  id: string;
  name: string;
  defaultPrice: number;
}

export interface Order {
  id: string;
  number: number;
  customer: Customer;
  repairType: RepairType | null;
  description: string;
  photoUrl: string | null;
  price: number;
  deposit: number;
  status: OrderStatus;
  estimatedDate: string | null;
  notifiedAt: string | null;
  createdAt: string;
  readyAt: string | null;
  pickedUpAt: string | null;
  history: OrderStatusLog[];
}

export interface OrdersPage {
  data: Order[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

/** El backend serializa los Decimal como string con dos decimales. */
export interface Supply {
  id: string;
  name: string;
  unit: string;
  stock: string;
  minStock: string;
  active: boolean;
}

export interface StockMovement {
  id: string;
  supplyId: string;
  type: MovementType;
  quantity: string;
  note: string | null;
  orderId: string | null;
  createdAt: string;
}

export interface MovementResult {
  supply: Supply;
  movement: StockMovement;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: { email: string };
}

export interface Session {
  token: string;
  email: string;
}

export interface NewOrderInput {
  customer: { name: string; phone: string };
  description: string;
  price: number;
  deposit?: number;
  estimatedDate?: string;
}

export interface NewSupplyInput {
  name: string;
  unit: string;
  stock?: number;
  minStock?: number;
}

export interface MovementInput {
  type: MovementType;
  quantity?: number;
  stock?: number;
  note?: string;
}
