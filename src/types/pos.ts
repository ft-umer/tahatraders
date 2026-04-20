export interface Product {
  _id: string;
  name: string;
  costPrice: number;
  price: number;
  category: string;
  image?: string;
  sku: string;
  unit?:string;
  stock: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  customTotal?: number; // 👈 NEW (editable total)
  total?: number; // 👈 NEW (final total after adjustments)
  maxQuantity?: number; // 👈 NEW (for returns)
}


export interface Category {
  id: string;
  name: string;
  icon: string;
}

export type PaymentMethod = 'cash' | 'online' | 'credit' | 'split';

export interface OrderTaker {
  id: string;
  name: string;
  pin: string;
  active: boolean;
}

export interface Transaction {
  _id: string;
  items: CartItem[];
  total: number;
  paymentMethod: PaymentMethod;
  timestamp: Date;
  type: "sale" | "return";
  customer?: Customer;
  orderTaker?: OrderTaker;
  invoiceNo: string;
  debit?: number;
  credit?: number;
}



export interface Customer {
  _id: string;
  name: string;
  phone: string;
}