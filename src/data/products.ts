import { Product, Category } from '@/types/pos';

export const categories: Category[] = [
  { id: 'all', name: 'All Items', icon: 'LayoutGrid' },
  { id: 'shirts', name: 'Shirts', icon: 'Shirt' },
  { id: 'pants', name: 'Pants', icon: 'CircleDashed' },
  { id: 'dresses', name: 'Dresses', icon: 'Sparkles' },
  { id: 'accessories', name: 'Accessories', icon: 'Watch' },
  { id: 'shoes', name: 'Shoes', icon: 'Footprints' },
];

export const products: Product[] = [
  // Shirts
  { id: '1', name: 'Classic White Tee', price: 29.99, category: 'shirts', sku: 'SH001', stock: 45 },
  { id: '2', name: 'Navy Polo', price: 49.99, category: 'shirts', sku: 'SH002', stock: 32 },
  { id: '3', name: 'Striped Oxford', price: 69.99, category: 'shirts', sku: 'SH003', stock: 28 },
  { id: '4', name: 'Black V-Neck', price: 34.99, category: 'shirts', sku: 'SH004', stock: 50 },
  { id: '5', name: 'Denim Shirt', price: 79.99, category: 'shirts', sku: 'SH005', stock: 15 },
  
  // Pants
  { id: '6', name: 'Slim Fit Jeans', price: 89.99, category: 'pants', sku: 'PT001', stock: 40 },
  { id: '7', name: 'Chino Khaki', price: 59.99, category: 'pants', sku: 'PT002', stock: 35 },
  { id: '8', name: 'Black Trousers', price: 79.99, category: 'pants', sku: 'PT003', stock: 25 },
  { id: '9', name: 'Cargo Pants', price: 69.99, category: 'pants', sku: 'PT004', stock: 20 },
  
  // Dresses
  { id: '10', name: 'Summer Floral', price: 99.99, category: 'dresses', sku: 'DR001', stock: 18 },
  { id: '11', name: 'Little Black Dress', price: 129.99, category: 'dresses', sku: 'DR002', stock: 12 },
  { id: '12', name: 'Midi Wrap', price: 89.99, category: 'dresses', sku: 'DR003', stock: 22 },
  { id: '13', name: 'Maxi Bohemian', price: 119.99, category: 'dresses', sku: 'DR004', stock: 10 },
  
  // Accessories
  { id: '14', name: 'Leather Belt', price: 45.99, category: 'accessories', sku: 'AC001', stock: 60 },
  { id: '15', name: 'Silk Scarf', price: 39.99, category: 'accessories', sku: 'AC002', stock: 30 },
  { id: '16', name: 'Sunglasses', price: 79.99, category: 'accessories', sku: 'AC003', stock: 25 },
  { id: '17', name: 'Watch Silver', price: 199.99, category: 'accessories', sku: 'AC004', stock: 8 },
  
  // Shoes
  { id: '18', name: 'White Sneakers', price: 119.99, category: 'shoes', sku: 'SH001', stock: 30 },
  { id: '19', name: 'Leather Loafers', price: 149.99, category: 'shoes', sku: 'SH002', stock: 15 },
  { id: '20', name: 'Ankle Boots', price: 169.99, category: 'shoes', sku: 'SH003', stock: 12 },
];
