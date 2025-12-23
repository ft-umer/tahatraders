import { Button } from '@/components/ui/button';
import { CartItem as CartItemType } from '@/types/pos';
import { Minus, Plus, Trash2 } from 'lucide-react';

interface CartItemProps {
  item: CartItemType & { maxQuantity?: number };
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
  mode?: 'sale' | 'return';
}

export function CartItem({
  item,
  onUpdateQuantity,
  onRemove,
  mode = 'sale'
}: CartItemProps) {
  const { product, quantity, maxQuantity } = item;
  const subtotal = product.price * quantity;

  const maxAllowed =
    mode === 'return'
      ? maxQuantity ?? quantity
      : product.stock;

  const handleManualChange = (value: string) => {
    let qty = Number(value);

    if (isNaN(qty)) return;
    if (qty < 1) qty = 1;
    if (qty > maxAllowed) qty = maxAllowed;

    onUpdateQuantity(product._id, qty);
  };

  return (
    <div className="flex items-center gap-3 p-3 bg-secondary rounded-lg">
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{product.name}</p>
        <p className="text-sm text-muted-foreground">
          Rs {product.price.toFixed()} each
        </p>
        {mode === 'return' && (
          <p className="text-xs text-warning">
            Max return: {maxAllowed}
          </p>
        )}
      </div>

      {/* Quantity Controls */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={() =>
            onUpdateQuantity(product._id, Math.max(1, quantity - 1))
          }
        >
          <Minus className="w-4 h-4" />
        </Button>

        <input
          type="number"
          min={1}
          max={maxAllowed}
          value={quantity}
          onChange={(e) => handleManualChange(e.target.value)}
          className="w-14 text-center border rounded-md bg-background"
        />

        <Button
          variant="ghost"
          size="icon"
          onClick={() =>
            onUpdateQuantity(
              product._id,
              Math.min(maxAllowed, quantity + 1)
            )
          }
          disabled={quantity >= maxAllowed}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      <div className="text-right min-w-[80px]">
        <p className="font-semibold">Rs {subtotal.toFixed()}</p>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive"
          onClick={() => onRemove(product._id)}
        >
          <Trash2 className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}
