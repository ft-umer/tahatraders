import { Product } from '@/types/pos';
import { AlertTriangle } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const isLowStock = product.stock > 0 && product.stock <= 5;
  const isOutOfStock = product.stock === 0;

  return (
    <div
      className={`cursor-pointer w-full flex flex-col rounded-xl overflow-hidden 
                  shadow-md hover:shadow-lg transition-shadow group
                  bg-background text-foreground
                  dark:bg-background-dark dark:text-foreground-dark
                  ${isOutOfStock ? 'opacity-50' : ''}`}
      onClick={() => !isOutOfStock && onAddToCart(product)}
    >
      {/* Product Image */}
      <div className="relative w-full h-20 flex items-center justify-center overflow-hidden
                      bg-secondary dark:bg-secondary-dark">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full text-muted-foreground dark:text-muted-foreground-dark">
            No Image
          </div>
        )}

        {/* Stock Badges */}
        {isLowStock && (
          <span className="absolute top-2 right-2 px-2 py-0.5 bg-yellow-400 text-white text-xs rounded-full animate-pulse">
            Low
          </span>
        )}
        {isOutOfStock && (
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-red-500/80 px-2 py-0.5 rounded text-xs text-white">
            <AlertTriangle className="w-3 h-3" /> Out
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-2 flex flex-col items-center text-center">
        <p className="font-bold text-foreground dark:text-foreground-dark">{product.sku}</p>
        <p className="font-semibold text-sm truncate w-full text-foreground dark:text-foreground-dark">
          {product.name}
        </p>
        <p className="text-muted-foreground dark:text-muted-foreground-dark text-sm">
          Rs {product.price.toFixed(2)}
        </p>
      </div>
    </div>
  );
}
