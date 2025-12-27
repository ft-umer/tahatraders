export interface Product {
  id: string;
  name: string;
  costPrice: number;
  price: number;
  category: string;
  image?: string;
  sku: string;
  stock: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
}

export type PaymentMethod = 'cash' | 'online' | 'credit';

export interface OrderTaker {
  id: string;
  name: string;
  pin: string;
  active: boolean;
}

export interface Transaction {
  id: string;
  items: CartItem[];
  total: number;
  paymentMethod: PaymentMethod;
  timestamp: Date;
}



export interface Customer {
  _id: string;
  name: string;
  phone: string;
}