import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Cart } from "@/components/pos/Cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CartItem, Transaction } from "@/types/pos";
import { CategorySidebar } from "@/components/pos/CategorySidebar";
import { categories } from "@/data/products";

const ReturnSale = () => {
  const [invoiceNo, setInvoiceNo] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [originalTransaction, setOriginalTransaction] = useState<Transaction | null>(null);
  const [originalItems, setOriginalItems] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("dashboard");

  // Fetch all transactions on load
  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get("https://hb-backend-black.vercel.app/api/transactions", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTransactions(Array.isArray(res.data) ? res.data : res.data.transactions ?? res.data.data ?? []);
      } catch (err) {
        console.error(err);
        toast.error("Failed to fetch transactions");
      }
    };
    fetchTransactions();
  }, []);

  // Load invoice
  const fetchInvoice = () => {
    if (!invoiceNo.trim()) return toast.error("Enter invoice number");

    const tx = transactions.find(
      t =>
        (t.invoiceNo && t.invoiceNo.toLowerCase().endsWith(invoiceNo.toLowerCase())) ||
        t._id === invoiceNo
    );
    if (!tx) return toast.error("Invoice not found");

    const items = (tx.items ?? []).filter(i => i?.product).map(i => ({
      product: i.product,
      quantity: i.quantity ?? 0,
      maxQuantity: i.quantity ?? 0,
    }));

    setOriginalTransaction(tx);
    setOriginalItems(items);
    setCartItems(items);

    toast.success("Invoice loaded");
  };

  // Update cart quantity
  const updateQuantity = (id: string, qty: number) => {
    setCartItems(prev =>
      prev.map(item => (item.product._id === id ? { ...item, quantity: Math.min(qty, item.maxQuantity) } : item))
    );
  };

  // Remove item
  const removeItem = (id: string) => {
    setCartItems(prev => prev.filter(i => i.product._id !== id));
  };

  const refundTotal = useMemo(() => {
  if (!originalItems || !cartItems) return 0;

  // Calculate refund based on difference between original quantity and current quantity
  return originalItems.reduce((sum, orig) => {
    const currentItem = cartItems.find(ci => ci.product._id === orig.product._id);
    const qtyReturned = currentItem ? orig.quantity - currentItem.quantity : orig.quantity;
    return sum + (qtyReturned > 0 ? qtyReturned * orig.product.price : 0);
  }, 0);
}, [originalItems, cartItems]);
  // Submit return
 const submitReturn = async () => {
  if (!originalTransaction) {
    toast.error("Load a transaction first");
    return;
  }

  const returnedItems = originalItems.map(orig => {
    const current = cartItems.find(ci => ci.product._id === orig.product._id);
    const returnedQty = orig.quantity - (current?.quantity ?? 0);

    return returnedQty > 0
      ? { product: orig.product._id, quantity: returnedQty }
      : null;
  }).filter(Boolean);

  if (returnedItems.length === 0) {
    toast.error("Nothing to return");
    return;
  }

  const fullReturn = returnedItems.every(
    ri => {
      const orig = originalItems.find(o => o.product._id === ri.product);
      return orig && ri.quantity === orig.quantity;
    }
  );

  try {
    const token = localStorage.getItem("token");

    await axios.post(
      "http://localhost:5000/api/transactions/return",
      {
        originalTransactionId: originalTransaction._id,
        items: returnedItems,
        refundAmount: refundTotal,
        fullReturn, // 🔥 KEY FLAG
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    toast.success(fullReturn ? "Transaction fully refunded & deleted" : "Partial refund processed");

    // reset UI
    setCartItems([]);
    setOriginalItems([]);
    setOriginalTransaction(null);
    setInvoiceNo("");

  } catch (err) {
    console.error(err);
    toast.error("Return failed");
  }
};


  return (
    <div className="pos-grid bg-background">
      <CategorySidebar
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />
      <main className="flex-1 p-6 space-y-4">
        <h1 className="text-xl font-semibold">Return Sale</h1>

        <div className="flex gap-2 max-w-md">
          <Input
            placeholder="Enter Invoice / Transaction ID"
            value={invoiceNo}
            onChange={e => setInvoiceNo(e.target.value)}
          />
          <Button onClick={fetchInvoice}>Search</Button>
        </div>

        {originalTransaction && (
          <div className="text-sm text-muted-foreground">
            Customer: {originalTransaction.customer?.name || "Walk In"} | Phone: {originalTransaction.customer?.phone || "-"}
          </div>
        )}
      </main>

      <Cart
        items={cartItems}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onClearCart={() => setCartItems([])}
        onCheckout={submitReturn} // ✅ refund function
        mode="return"
        refundTotal={refundTotal}
      />
    </div>
  );
};

export default ReturnSale;
