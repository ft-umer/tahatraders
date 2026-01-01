import { Button } from '@/components/ui/button';
import { CartItem as CartItemType } from '@/types/pos';
import { Minus, Plus, Trash2 } from 'lucide-react';

interface CartItemProps {
  item: CartItemType & { maxQuantity?: number };
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onUpdateTotal: (productId: string, total: number) => void;
  onRemove: (productId: string) => void;
  mode?: 'sale' | 'return';
}

export function CartItem({
  item,
  onUpdateQuantity,
  onUpdateTotal,
  onRemove,
  mode = 'sale'
}: CartItemProps) {
  const { product, quantity, maxQuantity, customTotal } = item;

  const calculatedSubtotal = product.price * quantity;
  const subtotal = customTotal ?? calculatedSubtotal;

  const maxAllowed =
    mode === 'return'
      ? maxQuantity ?? quantity
      : product.stock;

  const handleManualQtyChange = (value: string) => {
    let qty = Number(value);
    if (isNaN(qty)) return;
    if (qty < 1) qty = 1;
    if (qty > maxAllowed) qty = maxAllowed;
    onUpdateQuantity(product._id, qty);
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border bg-card px-4 py-3 shadow-sm hover:shadow transition">
      
      {/* Product Info */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold truncate">{product.name}</p>
        <p className="text-xs text-muted-foreground">
          Rs {product.price.toFixed(2)} / unit
        </p>
      </div>

      {/* Quantity Controls */}
      <div className="flex items-center gap-1 rounded-lg border bg-background px-1 py-0.5">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() =>
            onUpdateQuantity(product._id, Math.max(1, quantity - 1))
          }
        >
          <Minus className="h-3.5 w-3.5" />
        </Button>

        <input
          type="number"
          min={1}
          max={maxAllowed}
          value={quantity}
          onChange={(e) => handleManualQtyChange(e.target.value)}
          className="w-12 bg-transparent text-center text-sm outline-none"
        />

        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() =>
            onUpdateQuantity(product._id, Math.min(maxAllowed, quantity + 1))
          }
          disabled={quantity >= maxAllowed}
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Total + Actions */}
      <div className="flex flex-col items-end gap-1 min-w-[120px]">
        <input
          type="number"
          className="w-24 rounded-md border bg-background px-2 py-1 text-right text-sm font-medium focus:ring-1 focus:ring-primary outline-none"
          value={customTotal ?? subtotal}
          onChange={(e) =>
            onUpdateTotal(product._id, Number(e.target.value))
          }
        />

        {customTotal !== undefined && (
          <p className="text-[10px] text-muted-foreground">
            Original: Rs {calculatedSubtotal.toFixed(2)}
          </p>
        )}

        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-destructive hover:bg-destructive/10"
          onClick={() => onRemove(product._id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
