// ─── Terminal history items ──────────────────────────────

export type HistoryItemType = 'ascii' | 'text' | 'table';

export interface TableData {
  headers: string[];
  rows: string[][];
}

export interface HistoryItem {
  id: number;
  type: HistoryItemType;
  content: string | TableData;
  cls?: string;
}

/** Partial item before ID is assigned (used by MOTD, printLines, etc.) */
export type HistoryItemSeed = Omit<HistoryItem, 'id'>;

// ─── Input modes ─────────────────────────────────────────

export type InputMode =
  | 'command'
  | 'select_address'
  | 'upi'
  | 'confirm_pay'
  | 'profile_name'
  | 'profile_phone'
  | 'add_address';

// ─── Cart ────────────────────────────────────────────────

export interface CartItem {
  id: string | number;
  name: string;
  price: number;
  qty: number;
}

export interface Product {
  id: string | number;
  name: string;
  price: number;
  stock: number;
}

// ─── Profile ─────────────────────────────────────────────

export interface UserProfile {
  name: string;
  phone: string;
}

// ─── Orders ──────────────────────────────────────────────

export interface PendingOrder {
  total: number;
  orderId?: string;
  upiId?: string;
  address?: string | null;
}
