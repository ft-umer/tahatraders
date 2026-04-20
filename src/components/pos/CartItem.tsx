import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { CartItem as CartItemType } from "@/types/pos";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

interface CartItemProps {
  item: CartItemType & { maxQuantity?: number };
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onUpdateTotal: (productId: string, total: number) => void;
  onRemove: (productId: string) => void;
  mode?: "sale" | "return";
}

export function CartItem({
  item,
  onUpdateQuantity,
  onUpdateTotal,
  onRemove,
  mode = "sale",
}: CartItemProps) {
  const { product, quantity, maxQuantity, customTotal } = item;

  const calculatedSubtotal = product.price * quantity;
  const subtotal = customTotal ?? calculatedSubtotal;

  const unitPrice = quantity > 0 ? subtotal / quantity : product.price;

  const maxAllowed =
    mode === "return" ? maxQuantity ?? quantity : product.stock;

  const handleManualQtyChange = (value: string) => {
    let qty = Number(value);
    if (isNaN(qty)) return;
    if (qty < 1) qty = 1;
    if (qty > maxAllowed) qty = maxAllowed;

    onUpdateQuantity(product._id, qty);
    onUpdateTotal(product._id, unitPrice * qty);
  };

  const handleUnitPriceChange = (value: string) => {
    const price = Number(value);
    if (isNaN(price) || price < 0) return;
    onUpdateTotal(product._id, price * quantity);
  };

  const [unitPriceInput, setUnitPriceInput] = useState(unitPrice.toFixed(2));
  const [isEditingUnitPrice, setIsEditingUnitPrice] = useState(false);

  useEffect(() => {
    if (!isEditingUnitPrice) {
      setUnitPriceInput(unitPrice.toFixed(2));
    }
  }, [unitPrice, isEditingUnitPrice]);

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm transition hover:shadow-md">
      {/* TOP ROW: Name + Unit Price */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold leading-snug break-words">
            {product.name}
          </p>
          {mode === "return" && (
            <Badge variant="outline" className="text-xs w-fit">
              Return
            </Badge>
          )}
        </div>

        <div className="flex flex-col items-end gap-1">
          <span className="text-xs text-muted-foreground">Unit Price</span>
          <Input
            type="number"
            step="0.01"
            value={unitPriceInput}
            onFocus={(e) => {
              setIsEditingUnitPrice(true);
              e.target.select();
            }}
            onChange={(e) => {
              setUnitPriceInput(e.target.value);
            }}
            onBlur={() => {
              setIsEditingUnitPrice(false);
              handleUnitPriceChange(unitPriceInput);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                (e.target as HTMLInputElement).blur();
              }
              if (e.key === "Escape") {
                setIsEditingUnitPrice(false);
                setUnitPriceInput(unitPrice.toFixed(2));
              }
            }}
            className="h-8 w-28 text-right text-sm font-medium tabular-nums"
          />
        </div>
      </div>

      <Separator className="my-3" />

      {/* BOTTOM ROW: Qty + Total + Remove */}
      <div className="flex items-center justify-between">
        {/* Quantity */}
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Quantity</span>
          <div className="flex items-center rounded-lg border bg-background">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-r-none"
              onClick={() =>
                handleManualQtyChange(String(Math.max(1, quantity - 1)))
              }
            >
              <Minus className="h-4 w-4" />
            </Button>

            <Input
              type="number"
              min={1}
              max={maxAllowed}
              value={quantity}
              onChange={(e) => handleManualQtyChange(e.target.value)}
              className="h-8 w-14 rounded-none border-x-0 text-center text-sm"
            />

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-l-none"
              onClick={() =>
                handleManualQtyChange(
                  String(Math.min(maxAllowed, quantity + 1))
                )
              }
              disabled={quantity >= maxAllowed}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Total + Remove */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-lg font-semibold">Rs {subtotal.toFixed(2)}</p>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-destructive hover:bg-destructive/10"
            onClick={() => onRemove(product._id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
