import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Cart } from "@/components/pos/Cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CartItem, Transaction } from "@/types/pos";
import { CategorySidebar } from "@/components/pos/CategorySidebar";
import { categories } from "@/data/products";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const ReturnSale = () => {
  const [invoiceNo, setInvoiceNo] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [originalTransaction, setOriginalTransaction] =
    useState<Transaction | null>(null);
  const [originalItems, setOriginalItems] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("dashboard");
  const [returns, setReturns] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const returnsPerPage = 5; // adjust per page

  // Filter returns for current invoice
const filteredReturns = originalTransaction
  ? returns.filter((rt) => {
      const origId =
        typeof rt.originalTransactionId === "string"
          ? rt.originalTransactionId
          : rt.originalTransactionId?._id;

      return origId === originalTransaction._id.toString();
    })
  : returns;


  const totalPages = Math.ceil(filteredReturns.length / returnsPerPage);

  const paginatedReturns = useMemo(() => {
    const start = (currentPage - 1) * returnsPerPage;
    return filteredReturns.slice(start, start + returnsPerPage);
  }, [filteredReturns, currentPage]);

  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  // Fetch all transactions on load
  const fetchTransactions = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        "https://tahatradersbackend.vercel.app/api/transactions",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      setTransactions(res.data.transactions || []);
      console.log(res.data.transactions);
      
    } catch (err) {
      toast.error("Failed to fetch transactions");
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  useEffect(() => {
    const fetchReturns = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        const res = await axios.get(
          "https://tahatradersbackend.vercel.app/api/transactions/returns",
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        setReturns(res.data.returns || []);
        console.log(res.data.returns);
      } catch (err) {
        console.error(err);
        toast.error("Failed to fetch returns");
      } finally {
        setLoading(false);
      }
    };

    fetchReturns();
  }, []);

  // Reset currentPage when a new invoice is loaded
  const fetchInvoice = () => {
    if (!invoiceNo.trim()) return toast.error("Enter invoice number");

    const tx = transactions.find(
      (t) =>
        t.type === "sale" &&
        ((t.invoiceNo &&
          t.invoiceNo.toLowerCase().endsWith(invoiceNo.toLowerCase())) ||
          t._id === invoiceNo),
    );

    if (!tx) {
      toast.error("Sale invoice not found");
      return;
    }

    const items = (tx.items ?? [])
      .filter((i) => i?.product)
      .map((i) => ({
        product: i.product,
        quantity: i.quantity ?? 0,
        maxQuantity: i.quantity ?? 0,
      }));

    setOriginalTransaction(tx);
    setOriginalItems(items);
    setCartItems(items);
    setCurrentPage(1); // reset pagination

    toast.success("Invoice loaded");
  };

  const handleUpdateTotal = (productId: string, total: number) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.product._id === productId ? { ...item, customTotal: total } : item,
      ),
    );
  };

  // Update cart quantity
  const updateQuantity = (id: string, qty: number) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.product._id === id
          ? { ...item, quantity: Math.min(qty, item.maxQuantity) }
          : item,
      ),
    );
  };

  // Remove item
  const removeItem = (id: string) => {
    setCartItems((prev) => prev.filter((i) => i.product._id !== id));
  };

  const refundTotal = useMemo(() => {
    if (!originalItems || !cartItems) return 0;
    return originalItems.reduce((sum, orig) => {
      const currentItem = cartItems.find(
        (ci) => ci.product._id === orig.product._id,
      );
      const qtyReturned = currentItem
        ? orig.quantity - currentItem.quantity
        : orig.quantity;
      return sum + (qtyReturned > 0 ? qtyReturned * orig.product.price : 0);
    }, 0);
  }, [originalItems, cartItems]);

  // Submit return
  const submitReturn = async () => {
    if (!originalTransaction) {
      toast.error("Load a transaction first");
      return;
    }

    const returnedItems = originalItems
      .map((orig) => {
        const current = cartItems.find(
          (ci) => ci.product._id === orig.product._id,
        );
        const returnedQty = orig.quantity - (current?.quantity ?? 0);
        if (returnedQty <= 0) return null;
        return { product: orig.product._id, quantity: returnedQty };
      })
      .filter(Boolean);

    if (returnedItems.length === 0) {
      toast.error("Nothing to return");
      return;
    }

    const fullReturn = returnedItems.every((ri) => {
      const orig = originalItems.find((o) => o.product._id === ri.product);
      return orig && ri.quantity === orig.quantity;
    });

    try {
      const token = localStorage.getItem("token");

      await axios.post(
        "https://tahatradersbackend.vercel.app/api/transactions/return",
        {
          originalTransactionId: originalTransaction._id,
          items: returnedItems,
          refundAmount: refundTotal,
          fullReturn,
          customerId: originalTransaction.customer?._id || null,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      toast.success(
        fullReturn
          ? "Transaction fully refunded & deleted"
          : "Partial refund processed",
      );

      setCartItems([]);
      setOriginalItems([]);
      setOriginalTransaction(null);
      setInvoiceNo("");
    } catch (err) {
      console.error(err);
      toast.error("Return failed");
    }
  };

  const Loader = () => (
    <div className="flex items-center justify-center py-10 text-muted-foreground">
      <div className="flex flex-col items-center gap-3">
        <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24" fill="none">
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
        <p>Loading returns...</p>
      </div>
    </div>
  );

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
            onChange={(e) => setInvoiceNo(e.target.value)}
          />
          <Button onClick={fetchInvoice}>Search</Button>
        </div>

        {originalTransaction && (
          <div className="text-sm text-muted-foreground">
            Customer: {originalTransaction.customer?.name || "Walk In"} | Phone:{" "}
            {originalTransaction.customer?.phone || "-"}
          </div>
        )}

        {/* Return History Table */}
        <div className="mt-6 space-y-4">
          <h2 className="text-xl font-semibold">Return History</h2>

          {loading ? (
            <Loader />
          ) : filteredReturns.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">
              {originalTransaction
                ? "No returns for this invoice"
                : "No returns found"}
            </p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Return ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Refund</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedReturns.map((rt) => (
                    <TableRow
                      key={rt._id}
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => {
                        if (rt.originalTransactionId) {
                          setInvoiceNo(rt.invoiceNo.toString());
                          setTimeout(fetchInvoice, 0);
                        }
                      }}
                    >
                      <TableCell>
                        {new Date(rt.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{rt._id.slice(-6).toUpperCase()}</TableCell>
                      
                      <TableCell>{rt.customer?.name || "Walk In"}</TableCell>
                      <TableCell>
                        {rt.fullReturn ? (
                          <span className="px-2 py-1 rounded bg-red-100 text-red-600 text-xs font-medium">
                            Full Return
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded bg-yellow-100 text-yellow-700 text-xs font-medium">
                            Partial Return
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        Rs {rt.refundAmount}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Page {currentPage} of {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage === 1}
                      onClick={() => goToPage(currentPage - 1)}
                    >
                      Previous
                    </Button>
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <Button
                        key={i}
                        size="sm"
                        variant={currentPage === i + 1 ? "default" : "outline"}
                        onClick={() => goToPage(i + 1)}
                      >
                        {i + 1}
                      </Button>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage === totalPages}
                      onClick={() => goToPage(currentPage + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Cart
        onUpdateTotal={handleUpdateTotal}
        items={cartItems}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onClearCart={() => setCartItems([])}
        onCheckout={submitReturn}
        mode="return"
        refundTotal={refundTotal}
      />
    </div>
  );
};

export default ReturnSale;
