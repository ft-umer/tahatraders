import { Button } from "@/components/ui/button";
import { CartItem as CartItemType } from "@/types/pos";
import { CartItem } from "./CartItem";

interface CartProps {
  items: CartItemType[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onCheckout: (paymentMethod?: "cash" | "online" | "credit") => void;
  mode?: "sale" | "return";
  refundTotal?: number;
}

export function Cart({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCheckout,
  mode = "sale",
  refundTotal
}: CartProps) {
  const total =
    mode === "return" && refundTotal !== undefined
      ? refundTotal
      : items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <aside className="bg-card max-h-screen flex flex-col border-l">
      <header className="p-4 border-b">
        <h2 className="font-semibold">{mode === "return" ? "Return Items" : "Current Sale"}</h2>
      </header>

      <div className="flex-1 overflow-auto p-3 space-y-2">
        {items.map(item => (
          <CartItem
            key={item.product._id}
            item={item}
            onUpdateQuantity={onUpdateQuantity}
            onRemove={onRemoveItem}
            mode={mode}
          />
        ))}
      </div>

      {(mode === "sale" ? items.length > 0 : true) && (
        <div className="p-4 border-t space-y-4">
          <div className="flex justify-between font-bold">
            <span>{mode === "return" ? "Refund Total" : "Total"}</span>
            <span className="text-primary">Rs {total.toFixed()}</span>
          </div>

          {mode === "sale" && (
            <div className="grid grid-cols-3 gap-2">
              <Button onClick={() => onCheckout("cash")}>Cash</Button>
              <Button onClick={() => onCheckout("online")}>Online</Button>
              <Button onClick={() => onCheckout("credit")}>Credit</Button>
            </div>
          )}

          <Button
            variant={mode === "return" ? "destructive" : "checkout"}
            className="w-full"
            onClick={() => onCheckout()} // ✅ call function for refund
          >
            {mode === "return"
              ? `Process Refund • Rs ${total.toFixed()}`
              : `Complete Sale • Rs ${total.toFixed()}`}
          </Button>
        </div>
      )}
    </aside>
  );
}
