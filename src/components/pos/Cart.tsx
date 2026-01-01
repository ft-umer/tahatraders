import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CartItem as CartItemType } from "@/types/pos";
import { CartItem } from "./CartItem";

interface CartProps {
  items: CartItemType[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onUpdateTotal: (productId: string, total: number) => void; // ✅ ADD
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onCheckout: (payment: { method: "cash" | "online" | "credit" | "split"; cash?: number; online?: number; credit?: number }) => void;
  mode?: "sale" | "return";
  refundTotal?: number;
}



export function Cart({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onUpdateTotal,
  onCheckout,
  mode = "sale",
  refundTotal
}: CartProps) {

  const total =
    mode === "return" && refundTotal !== undefined
      ? refundTotal
      : items.reduce(
        (sum, item) =>
          sum +
          (item.customTotal !== undefined
            ? item.customTotal
            : item.product.price * item.quantity),
        0
      );


  const [showSplitInputs, setShowSplitInputs] = useState(false);
  const [cashAmount, setCashAmount] = useState(total);
  const [onlineAmount, setOnlineAmount] = useState(0);
  const [creditAmount, setCreditAmount] = useState(0);

  const handleSplitCheckout = () => {
    if (cashAmount + onlineAmount + creditAmount !== total) {
      alert("Cash + Online + Credit must equal total");
      return;
    }
    onCheckout({ method: "split", cash: cashAmount, online: onlineAmount, credit: creditAmount });
    setShowSplitInputs(false);
  };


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
            onUpdateTotal={onUpdateTotal}   // ✅ ADD
            onRemove={onRemoveItem}
            mode={mode}
          />

        ))}
      </div>

      {(mode === "sale" ? items.length > 0 : true) && (
        <div className="p-4 border-t space-y-4">
          <div className="flex justify-between font-bold">
            <span>{mode === "return" ? "Refund Total" : "Total"}</span>
            <span className="text-primary">Rs {total.toFixed(2)}</span>
          </div>

          {mode === "sale" && !showSplitInputs && (
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                className="transition-all duration-200"
                onClick={() => onCheckout({ method: "cash", cash: total })}
              >
                Cash
              </Button>

              <Button
                variant="outline"
                className="transition-all duration-200"
                onClick={() => onCheckout({ method: "online", online: total })}
              >
                Online
              </Button>

              <Button
                variant="outline"
                className="transition-all duration-200"
                onClick={() => onCheckout({ method: "credit" })}
              >
                Credit
              </Button>

              <Button
                variant="outline"
                className="col-span-3 transition-all duration-200"
                onClick={() => setShowSplitInputs(true)}
              >
                Split Payment
              </Button>
            </div>
          )}


          {showSplitInputs && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-muted-foreground">
                    Cash
                  </label>
                  <input
                    type="number"
                    className="w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={cashAmount}
                    onChange={(e) => setCashAmount(Number(e.target.value))}
                    placeholder="Enter cash amount"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-muted-foreground">
                    Online
                  </label>
                  <input
                    type="number"
                    className="w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={onlineAmount}
                    onChange={(e) => setOnlineAmount(Number(e.target.value))}
                    placeholder="Enter online amount"
                  />
                </div>
                
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-muted-foreground">
                    Credit
                  </label>
                  <input
                    type="number"
                    className="w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={creditAmount}
                    onChange={(e) => setCreditAmount(Number(e.target.value))}
                    placeholder="Enter credit amount"
                  />
                </div>
              </div>

              <Button className="w-full" onClick={handleSplitCheckout}>
                Pay Split • Rs {total.toFixed(2)}
              </Button>
            </div>
          )}

          {mode === "return" && (
            <Button
              variant="destructive"
              className="w-full"
              onClick={() => onCheckout({ method: "refund", cash: total })}
            >
              Process Refund • Rs {total.toFixed(2)}
            </Button>
          )}

        </div>
      )}
    </aside>
  );
}
