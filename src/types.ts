/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum TableStatus {
  IDLE = "IDLE",
  OCCUPIED = "OCCUPIED",
  BILLING = "BILLING"
}

export enum OrderItemStatus {
  PENDING = "PENDING",
  COOKING = "COOKING",
  READY = "READY",
  DELIVERED = "DELIVERED"
}

export interface Complement {
  name: string;
  price: number;
}

export interface ComplementGroup {
  name: string;
  type: "single" | "multiple";
  items: Complement[];
}

export interface TechnicalSheetItem {
  insumoId: string;
  qty: number;
  unit: string;
}

export interface Insumo {
  id: string;
  name: string;
  cost: number;
  unit: string; // Unidade base (ex: "g", "ml", "un")
  buyUnit: string; // Unidade de compra (ex: "kg", "l", "un")
  conversionFactor: number; // Fator de conversão (ex: 1000 para kg -> g)
  minStock: number;
}

export interface StockTransaction {
  id: string;
  productId?: string;
  insumoId?: string;
  type: "ENTRADA" | "SAIDA" | "PERDA" | "AJUSTE" | "PRODUCAO";
  qty: number;
  reason: string;
  userId: string;
  userName: string;
  timestamp: number;
}

export interface Product {
  id: string;
  catId: string;
  name: string;
  sku: string;
  price: number;
  costPrice: number;
  description: string;
  image?: string;
  printerTarget: "cozinha" | "bar" | "caixa";
  complements: ComplementGroup[];
  keyboardShortcut?: string;
  type?: "manufactured" | "industrialized";
  technicalSheet?: TechnicalSheetItem[];
  currentStock?: number;
}

export interface Category {
  id: string;
  name: string;
  parentId: string | null;
  icon: string;
  color: string;
  order: number;
  description?: string;
  image?: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  qty: number;
  selectedComplements: { groupName: string; complementName: string; price: number }[];
  notes?: string;
  status: OrderItemStatus;
  timestamp: number;
  waiterId: string;
}

export interface Customer {
  id: string;
  name: string;
  cep?: string;
  street: string;
  number: string;
  block?: string;
  apartment?: string;
  neighborhood: string;
  city: string;
  complement?: string;
  referencePoint?: string;
  phone?: string;
  countryCode: string; // e.g. +55
  mobile: string;      // Celular (chave principal de identificação, única)
  creditLimit?: number;
  deliveryFee?: number;
  notes?: string;
}

export interface Table {
  id: string;
  number: string;
  status: TableStatus;
  openedAt?: number;
  waiterId?: string;
  items: OrderItem[];
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerDeliveryFee?: number;
  isDelivery?: boolean;
}

export interface SaleRecord {
  id: string;
  tenantId: string;
  tableNumber: string;
  items: {
    name: string;
    qty: number;
    price: number;
  }[];
  subtotal: number;
  serviceCharge: number;
  discount: number;
  total: number;
  paymentMethod: "Dinheiro" | "Cartão" | "PIX";
  timestamp: number;
}

export interface TenantConfig {
  id: string;
  name: string;
  brandName: string;
  primaryColor: string;
  hasServiceCharge: boolean;
  serviceChargePercent: number;
  currency: string;
}
