import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { CategorySidebar } from "@/components/pos/CategorySidebar";
import { Transaction, Product } from "@/types/pos";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  ShoppingBag,
  ClipboardList,
  BarChart3,
  AlertTriangle,
  Package,
  Eye,
  ArrowDown,
  Loader2,
} from "lucide-react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/authContext";

const Admin = ({
  defaultTab,
}: {
  defaultTab?: "orders" | "customers" | "products" | "inventory";
}) => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState("sales");
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [creditDialogOpen, setCreditDialogOpen] = useState(false);
  const [creditAmount, setCreditAmount] = useState<number>(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<
    "orders" | "customers" | "products" | "inventory"
  >(() => {
    const tab = searchParams.get("tab"); // e.g., 'sales', 'products', etc.

    // Map sidebar tab query to Admin tab values
    const tabMap: Record<string, typeof activeTab> = {
      sales: "orders", // if your sidebar says 'Sales', it maps to orders tab
      trialBalance: "customers", // optional
      products: "products",
      inventory: "inventory",
    };

    return tab && tabMap[tab] ? tabMap[tab] : defaultTab || "orders";
  });

  useEffect(() => {
    const tab = new URLSearchParams(location.search).get("tab");
    const tabMap: Record<string, typeof activeTab> = {
      sales: "orders",
      trialBalance: "customers",
      products: "products",
      inventory: "inventory",
    };

    if (tab && tabMap[tab] && tabMap[tab] !== activeTab) {
      setActiveTab(tabMap[tab]);
    }
  }, [location.search]);

  useEffect(() => {
    const map: Record<typeof activeTab, string> = {
      orders: "sales",
      customers: "trialBalance",
      products: "products",
      inventory: "inventory",
    };

    setSelectedCategory(map[activeTab]);
  }, [activeTab]);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const navigate = useNavigate();
  const { user, loading } = useAuth();
  // Product Management
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    price: "",
    stock: "",
    unit: "",
    costPrice: "",
    image: "",
    sku: "",
  });

  const [searchQuery, setSearchQuery] = useState("");

  const [editingAmount, setEditingAmount] = useState<{
    id: string;
    field: "debit" | "credit";
    value: number;
  } | null>(null);

  const fetchProducts = async () => {
    try {
      const res = await axios.get(
        "https://tahatradersbackend.vercel.app/api/products",
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setProducts(res.data);
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to fetch products");
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await axios.get(
        "https://tahatradersbackend.vercel.app/api/transactions",
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      // Ensure we always have an array
      let transactionsArray: Transaction[] = [];
      if (Array.isArray(res.data)) {
        transactionsArray = res.data;
      } else if (Array.isArray(res.data.transactions)) {
        transactionsArray = res.data.transactions;
      } else if (Array.isArray(res.data.data)) {
        transactionsArray = res.data.data;
      }

      setTransactions(transactionsArray);
    } catch (err: any) {
      console.error(err);
      toast.error(
        err.response?.data?.message || "Failed to fetch transactions"
      );
      setTransactions([]);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchTransactions(); // <-- fetch transactions on mount
  }, []);

  const [deletingTransactionId, setDeletingTransactionId] = useState<string | null>(
    null
  );

  const handleDeleteTransaction = async (id: string) => {
    

    try {
      setDeletingTransactionId(id);
      const token = localStorage.getItem("token");
      await axios.delete(
        `https://tahatradersbackend.vercel.app/api/transactions/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Remove from local state
      setTransactions((prev) => prev.filter((t) => t._id !== id));
      toast.success("Transaction deleted successfully");
    } catch (err) {
      console.error("Delete Transaction Error:", err);
      toast.error("Failed to delete transaction");
    } finally {
      setDeletingTransactionId(null);
    }
  };

  const handleAddCredit = async () => {
    if (!selectedTransaction) {
      toast.error("Select a transaction first");
      return;
    }

    if (creditAmount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      const res = await axios.put(
        `https://tahatradersbackend.vercel.app/api/transactions/${selectedTransaction._id}`,
        { credit: creditAmount },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTransactions((prev) =>
        prev.map((t) =>
          t._id === selectedTransaction._id
            ? res.data.transaction || res.data
            : t
        )
      );

      toast.success(`Credit updated to Rs ${creditAmount}`);
      setCreditDialogOpen(false);
      setCreditAmount(0);
      setSelectedTransaction(null);
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to update credit");
    }
  };

  // Calculate running balance for each transaction
  const transactionsWithBalance = useMemo(() => {
    let balance = 0;
    return transactions
      .sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      )
      .map((t) => {
        const debit = t.debit ?? 0;
        const credit = t.credit ?? 0;
        balance += debit - credit;
        return { ...t, balance };
      });
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (!searchQuery) return transactionsWithBalance;
    return transactionsWithBalance.filter((t) =>
      t.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [transactionsWithBalance, searchQuery]);

  const filteredCustomers = useMemo(() => {
    const customersMap = new Map(
      transactions
        .filter(
          (t) =>
            t.customer?.phone &&
            (!searchQuery ||
              t.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()))
        )
        .map((t) => [t.customer.phone, t.customer])
    );
    return Array.from(customersMap.values());
  }, [transactions, searchQuery]);

  // Accepts either order or customer
  const sendLedger = async (data: {
    orderId?: string;
    customer?: { name: string; phone: string };
  }) => {
    try {
      const payload: any = {};

      if (data.orderId) {
        payload.orderId = data.orderId;
      } else if (data.customer) {
        payload.customerPhone = data.customer.phone;
      } else {
        toast.error("Invalid data for ledger");
        return;
      }

      const res = await axios.post(
        "https://tahatradersbackend.vercel.app/api/ledger/send",
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      if (res.data.url) {
        window.open(res.data.url, "_blank"); // opens WhatsApp chat with download link
      }

      toast.success("Ledger is ready in WhatsApp!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to send ledger");
    }
  };

  // Preview Ledger in browser
  const previewLedger = async (customer: { name: string; phone: string }) => {
    try {
      const res = await axios.get(
        `https://tahatradersbackend.vercel.app/api/ledger/download/${encodeURIComponent(
          customer.phone
        )}`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          responseType: "blob", // treat response as binary
        }
      );

      const file = new Blob([res.data], { type: "application/pdf" });
      const fileURL = URL.createObjectURL(file);
      window.open(fileURL, "_blank"); // open in new tab
    } catch (err) {
      console.error(err);
      toast.error("Failed to preview ledger");
    }
  };

  // Download Ledger as PDF
  const downloadLedger = async (customer: { name: string; phone: string }) => {
    try {
      const res = await axios.get(
        `https://tahatradersbackend.vercel.app/api/ledger/download/${encodeURIComponent(
          customer.phone
        )}`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          responseType: "blob",
        }
      );

      const file = new Blob([res.data], { type: "application/pdf" });
      const fileURL = URL.createObjectURL(file);

      const link = document.createElement("a");
      link.href = fileURL;
      link.download = `Ledger_${customer.name}_${customer.phone}.pdf`;
      link.click();
      URL.revokeObjectURL(fileURL);
    } catch (err) {
      console.error(err);
      toast.error("Failed to download ledger");
    }
  };

  // inside Admin component

  // Update debit/credit on server + update state locally
  const updateTransactionAmount = async (id, field, value) => {
    try {
      const token = localStorage.getItem("token");
      const t = transactions.find((t) => t._id === id);

      const saleTotal = calculateTotal(t);
      const newDebit = field === "debit" ? value : t.debit ?? 0;

      const newCredit = saleTotal - newDebit;

      const payload = {
        debit: newDebit,
        credit: newCredit,
        total: newCredit, // total is remaining balance
      };

      const res = await axios.put(
        `https://tahatradersbackend.vercel.app/api/transactions/${id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTransactions((prev) => prev.map((x) => (x._id === id ? res.data : x)));

      toast.success("Updated!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to update");
    }
  };

  useEffect(() => {
    if (loading) return; // wait until auth finishes loading

    if (!user) {
      navigate("/login");
      return;
    }

    if (user.role !== "superAdmin") {
      toast.error("You must be an admin to access this page");
      navigate("/login");
    }
  }, [user, loading]);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProductForm((prev) => ({ ...prev, image: file }));
  };

  const handleAddProduct = async () => {
    if (!productForm.name || !productForm.price || !productForm.stock) {
      toast.error("All fields are required");
      return;
    }

    try {
      setSaving(true);
      const formData = new FormData();
      formData.append("name", productForm.name);
      formData.append("category", productForm.category || "general");
      formData.append("price", productForm.price);
      formData.append("costPrice", productForm.costPrice);
      formData.append("unit", productForm.unit);
      formData.append("stock", productForm.stock);
      formData.append("sku", productForm.sku);

      // **Important:** key must match backend Multer field
      if (productForm.image) {
        formData.append("image", productForm.image); // backend expects "file"
      }

      const res = await axios.post(
        "https://tahatradersbackend.vercel.app/api/products",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      setProducts((prev) => [...prev, res.data]);
      setProductDialogOpen(false);
      setProductForm({
        name: "",
        category: "",
        price: "",
        stock: "",
        unit: "",
        image: "",
        sku: "",
        costPrice: "",
      });
      toast.success("Product added successfully!");
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to add product");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProduct = async () => {
    if (!editingProduct) return;

    try {
      setSaving(true);
      const formData = new FormData();
      formData.append("name", editingProduct.name);
      formData.append("category", editingProduct.category);
      formData.append("price", editingProduct.price.toString());
      formData.append("unit", editingProduct.unit);
      formData.append("costPrice", editingProduct.costPrice.toString());
      formData.append("stock", editingProduct.stock.toString());
      formData.append("sku", editingProduct.sku);

      if (productForm.image) {
        formData.append("file", productForm.image); // must match Multer
      }

      const res = await axios.put(
        `https://tahatradersbackend.vercel.app/api/products/${editingProduct._id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      // Update local state with returned product
      setProducts((prev) =>
        prev.map((p) => (p._id === editingProduct._id ? res.data : p))
      );

      toast.success("Product updated successfully!");
      setEditingProduct(null);
      setProductForm({
        name: "",
        category: "",
        price: "",
        stock: "",
        unit: "",
        image: "",
        sku: "",
        costPrice: "",
      });
      setProductDialogOpen(false);
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to update product");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStock = async (productId: string, newStock: number) => {
    try {
      const res = await axios.put(
        `https://tahatradersbackend.vercel.app/api/products/${productId}`,
        { stock: newStock },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setProducts((prev) =>
        prev.map((p) => (p._id === productId ? res.data : p))
      );
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to update stock");
    }
  };

  const calculateTotal = (t) => {
    return t.items.reduce((sum, item) => {
      const price = Number(item.product?.price || 0);
      return sum + price * item.quantity;
    }, 0);
  };

  const { totalSales, totalOrders } = useMemo(() => {
    const sales = transactions.reduce((sum, t) => sum + calculateTotal(t), 0);
    const orders = transactions.length;
    return { totalSales: sales, totalOrders: orders };
  }, [transactions]);

  // Low stock alerts
  const lowStockProducts = products.filter((p) => p.stock <= 5);
  const outOfStockProducts = products.filter((p) => p.stock === 0);

  const [units, setUnits] = useState([]);
  const [loadingUnits, setLoadingUnits] = useState(true);

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(
          "https://tahatradersbackend.vercel.app/api/units",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setUnits(res.data);
      } catch (err) {
        console.error("Failed to load units");
      } finally {
        setLoadingUnits(false);
      }
    };

    fetchUnits();
  }, []);

  const getUnitName = (id) => units.find((u) => u._id === id)?.name || "—";

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(
          "https://tahatradersbackend.vercel.app/api/categories",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setCategories(res.data);
      } catch (err) {
        console.error("Failed to load categories");
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchCategories();
  }, []);

  const getCategoryName = (id) =>
    categories.find((c) => c._id === id)?.name || "—";

  return (
    <div className="admin-grid bg-background">
      {/* Sidebar */}
      <CategorySidebar
        selectedCategory={selectedCategory}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);

          // sync sidebar click → admin tabs
          const map: Record<string, typeof activeTab> = {
            sales: "orders",
            trialBalance: "customers",
            products: "products",
            inventory: "inventory",
          };

          if (map[cat]) {
            setActiveTab(map[cat]);
            navigate(`/admin?tab=${cat}`);
          }
        }}
        handleBarcodeScan={() => {}}
      />

      {/* Admin Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4 text-sm">
              <div className="bg-card p-3 rounded-lg border">
                <span className="text-muted-foreground">Total Sales:</span>
                <span className="ml-2 font-bold text-primary">
                  Rs {totalSales.toFixed(2)}
                </span>
              </div>
              <div className="bg-card p-3 rounded-lg border">
                <span className="text-muted-foreground">Orders:</span>
                <span className="ml-2 font-bold">{totalOrders}</span>
              </div>
              <Link to="/sales">
                <Button variant="default" size="sm">
                  <BarChart3 className="w-4 h-4 mr-2" /> Sales Reports
                </Button>
              </Link>
            </div>
          </div>

          {lowStockProducts.length > 0 && (
            <div className="bg-warning/10 border border-warning/30 rounded-lg p-4 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-5 h-5 text-warning" />
                <h3 className="font-semibold text-warning">
                  Low Stock Alerts ({lowStockProducts.length} items)
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {lowStockProducts.map((product) => (
                  <div
                    key={product._id}
                    className={`flex items-center justify-between p-2 rounded ${
                      product.stock === 0
                        ? "bg-destructive/20"
                        : "bg-warning/20"
                    }`}
                  >
                    <span className="text-sm font-medium">{product.name}</span>
                    <span
                      className={`text-sm font-bold ${
                        product.stock === 0
                          ? "text-destructive"
                          : "text-warning"
                      }`}
                    >
                      {product.stock === 0 ? "OUT" : `${product.stock} left`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as any)}
            className="space-y-4"
          >
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="orders" className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4" /> Sales
              </TabsTrigger>
              <TabsTrigger
                value="customers"
                className="flex items-center gap-2"
              >
                <ClipboardList className="w-4 h-4" /> Customers
              </TabsTrigger>
              <TabsTrigger value="products" className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4" /> Products
              </TabsTrigger>
              <TabsTrigger
                value="inventory"
                className="flex items-center gap-2 relative"
              >
                <Package className="w-4 h-4" /> Inventory
                {lowStockProducts.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-warning text-[10px] font-bold flex items-center justify-center">
                    {lowStockProducts.length}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            {/* Orders Tab */}
            <TabsContent
              value="orders"
              className="bg-card rounded-lg border p-4"
            >
              <h2 className="text-lg font-semibold mb-4">Sales</h2>
              <div className="mb-4 flex justify-end">
                <Input
                  placeholder={
                    activeTab === "orders"
                      ? "Search by Invoice #"
                      : "Search by Invoice #"
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64"
                />
              </div>

              {transactions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No Sales yet
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sale ID</TableHead>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Items</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Credit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTransactions.map((t) => (
                      <TableRow key={t._id}>
                        <TableCell className="font-mono text-xs">{`HB-${t._id.slice(
                          0,
                          3
                        )}`}</TableCell>
                        <TableCell>{t.invoiceNo}</TableCell>
                        <TableCell>
                          {new Date(t.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell>{t.customer?.name || "-"}</TableCell>
                        <TableCell>{t.customer?.phone || "-"}</TableCell>
                        <TableCell>{t.customer?.address || "-"}</TableCell>
                        <TableCell>
                          {t.items
                            .map(
                              (i) =>
                                `${i.product?.name || "Unknown Product"} x${
                                  i.quantity
                                }`
                            )
                            .join(", ")}
                        </TableCell>
                        <TableCell>{t.paymentMethod}</TableCell>
                        <TableCell className="text-right font-bold">
                          Rs {t.total}
                        </TableCell>
                        <TableCell className="gap-2">
                          <span>Rs {t.credit || 0}</span>
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => {
                              if (!t.customer?.phone) {
                                toast.error(
                                  "Customer not found for this transaction"
                                );
                                return;
                              }

                              setSelectedTransaction(t);
                              setCreditAmount(t.credit || 0);
                              setCreditDialogOpen(true);
                            }}
                          >
                            Add Credit
                          </Button>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={deletingTransactionId === t._id}
                            onClick={() => handleDeleteTransaction(t._id)}
                          >
                            {deletingTransactionId === t._id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />  
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>

            {/* Customers Tab */}
            <TabsContent
              value="customers"
              className="bg-card rounded-lg border p-4"
            >
              <h2 className="text-lg font-semibold mb-4">Customers</h2>
              <div className="mb-4 flex justify-end">
                <Input
                  placeholder={
                    activeTab === "orders"
                      ? "Search by Invoice #"
                      : "Search by Invoice #"
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64"
                />
              </div>

              {transactions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No customers yet
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Phone</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCustomers.map((customer) => (
                      <TableRow key={customer.phone}>
                        <TableCell>{customer.phone}</TableCell>
                        <TableCell>{customer.name}</TableCell>
                        <TableCell className="flex gap-2">
                          {/* Send Ledger via WhatsApp */}
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => sendLedger({ customer })}
                            className="flex items-center gap-1"
                            title="Send Ledger"
                          >
                            <ClipboardList className="w-4 h-4" /> Send
                          </Button>

                          {/* Preview Ledger */}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => previewLedger(customer)}
                            className="flex items-center justify-center"
                            title="Preview Ledger"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>

                          {/* Download Ledger */}
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => downloadLedger(customer)}
                            className="flex items-center gap-1"
                            title="Download Ledger"
                          >
                            <ArrowDown className="w-4 h-4" /> Download
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>

            <TabsContent
              value="inventory"
              className="bg-card rounded-lg border p-4"
            >
              <h2 className="text-lg font-semibold mb-4">Inventory Overview</h2>

              {/* Low Stock Products */}
              {lowStockProducts.length > 0 ? (
                <div className="mb-6">
                  <h3 className="font-medium mb-2 text-warning">
                    Low Stock Products ({lowStockProducts.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {lowStockProducts.map((product) => (
                      <div
                        key={product._id}
                        className={`flex items-center justify-between p-2 rounded ${
                          product.stock === 0
                            ? "bg-destructive/20"
                            : "bg-warning/20"
                        }`}
                      >
                        <span className="text-sm font-medium">
                          {product.name}
                        </span>
                        <span
                          className={`text-sm font-bold ${
                            product.stock === 0
                              ? "text-destructive"
                              : "text-warning"
                          }`}
                        >
                          {product.stock === 0
                            ? "OUT"
                            : `${product.stock} left`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No low stock products.</p>
              )}

              {/* Out of Stock Products */}
              {outOfStockProducts.length > 0 && (
                <div>
                  <h3 className="font-medium mb-2 text-destructive">
                    Out of Stock Products ({outOfStockProducts.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {outOfStockProducts.map((product) => (
                      <div
                        key={product._id}
                        className="flex items-center justify-between p-2 rounded bg-destructive/20"
                      >
                        <span className="text-sm font-medium">
                          {product.name}
                        </span>
                        <span className="text-sm font-bold text-destructive">
                          OUT
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent
              value="products"
              className="bg-card rounded-lg border p-4"
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Product Management</h2>
                <Dialog
                  open={productDialogOpen}
                  onOpenChange={setProductDialogOpen}
                >
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="w-4 h-4 mr-2" /> Add Product
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>
                        {editingProduct ? "Edit Product" : "Add Product"}
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      <div>
                        <Label>SKU</Label>
                        <Input
                          value={
                            editingProduct
                              ? editingProduct.sku
                              : productForm.sku
                          }
                          onChange={(e) =>
                            editingProduct
                              ? setEditingProduct((prev) => ({
                                  ...prev!,
                                  sku: e.target.value,
                                }))
                              : setProductForm((prev) => ({
                                  ...prev,
                                  sku: e.target.value,
                                }))
                          }
                        />
                      </div>
                      <div>
                        <Label>Product Name</Label>
                        <Input
                          value={
                            editingProduct
                              ? editingProduct.name
                              : productForm.name
                          }
                          onChange={(e) =>
                            editingProduct
                              ? setEditingProduct((prev) => ({
                                  ...prev!,
                                  name: e.target.value,
                                }))
                              : setProductForm((prev) => ({
                                  ...prev,
                                  name: e.target.value,
                                }))
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Category</Label>

                        <select
                          className="w-full bg-background text-foreground border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                          value={
                            editingProduct
                              ? editingProduct.category
                              : productForm.category
                          }
                          onChange={(e) =>
                            editingProduct
                              ? setEditingProduct((prev) => ({
                                  ...prev!,
                                  category: e.target.value,
                                }))
                              : setProductForm((prev) => ({
                                  ...prev,
                                  category: e.target.value,
                                }))
                          }
                          disabled={loadingCategories}
                        >
                          <option value="">
                            {loadingCategories
                              ? "Loading categories..."
                              : "Select Category"}
                          </option>

                          {categories.map((cat) => (
                            <option key={cat._id} value={cat._id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Cost Price</Label>
                          <Input
                            type="number"
                            value={
                              editingProduct
                                ? editingProduct.costPrice
                                : productForm.costPrice
                            }
                            onChange={(e) =>
                              editingProduct
                                ? setEditingProduct((prev) => ({
                                    ...prev!,
                                    costPrice: parseFloat(e.target.value),
                                  }))
                                : setProductForm((prev) => ({
                                    ...prev,
                                    costPrice: e.target.value,
                                  }))
                            }
                          />
                        </div>
                        <div>
                          <Label>Selling Price</Label>
                          <Input
                            type="number"
                            value={
                              editingProduct
                                ? editingProduct.price
                                : productForm.price
                            }
                            onChange={(e) =>
                              editingProduct
                                ? setEditingProduct((prev) => ({
                                    ...prev!,
                                    price: parseFloat(e.target.value),
                                  }))
                                : setProductForm((prev) => ({
                                    ...prev,
                                    price: e.target.value,
                                  }))
                            }
                          />
                        </div>
                        <div>
                          <Label>Stock</Label>
                          <Input
                            type="number"
                            value={
                              editingProduct
                                ? editingProduct.stock
                                : productForm.stock
                            }
                            onChange={(e) =>
                              editingProduct
                                ? setEditingProduct((prev) => ({
                                    ...prev!,
                                    stock: parseInt(e.target.value),
                                  }))
                                : setProductForm((prev) => ({
                                    ...prev,
                                    stock: e.target.value,
                                  }))
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Unit</Label>

                          <select
                            className="w-full bg-background text-foreground border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                            value={
                              editingProduct
                                ? editingProduct.unit
                                : productForm.unit
                            }
                            onChange={(e) =>
                              editingProduct
                                ? setEditingProduct((prev) => ({
                                    ...prev!,
                                    unit: e.target.value,
                                  }))
                                : setProductForm((prev) => ({
                                    ...prev,
                                    unit: e.target.value,
                                  }))
                            }
                            disabled={loadingUnits}
                          >
                            <option value="">
                              {loadingUnits
                                ? "Loading units..."
                                : "Select Unit"}
                            </option>

                            {units.map((unit) => (
                              <option key={unit._id} value={unit._id}>
                                {unit.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <Label>Product Image</Label>
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                        />
                        {editingProduct?.image && (
                          <img
                            src={editingProduct.image}
                            className="w-32 h-32 object-cover rounded-md mt-2"
                          />
                        )}

                        {productForm.image && (
                          <img
                            src={productForm.image}
                            className="w-32 h-32 object-cover rounded-md mt-2"
                          />
                        )}
                      </div>
                      <Button
                        className="w-full"
                        onClick={
                          editingProduct ? handleSaveProduct : handleAddProduct
                        }
                        disabled={saving}
                      >
                        {editingProduct
                          ? saving
                            ? "Saving..."
                            : "Save Changes"
                          : saving
                          ? "Adding..."
                          : "Add Product"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Cost Price</TableHead>
                    <TableHead>Selling Price</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product._id}>
                      <TableCell className="font-mono text-xs">
                        {product.sku}
                      </TableCell>
                      <TableCell className="font-medium flex items-center gap-2">
                        {product.image && (
                          <img
                            src={product.image}
                            className="w-10 h-10 rounded object-cover"
                          />
                        )}
                        {product.name}
                      </TableCell>
                      <TableCell className="capitalize">
                        {getCategoryName(product.category)}
                      </TableCell>
                      <TableCell>Rs {product.costPrice}</TableCell>
                      <TableCell>Rs {product.price.toFixed(2)}</TableCell>
                      <TableCell className="text-right">
                        <Input
                          type="number"
                          value={product.stock}
                          className="w-20 ml-auto text-right"
                          min={0}
                          onChange={(e) =>
                            handleUpdateStock(
                              product._id,
                              parseInt(e.target.value) || 0
                            )
                          }
                        />
                      </TableCell>
                      <TableCell>{getUnitName(product.unit)}</TableCell>
                      <TableCell className="flex gap-2">
                        {/* Edit Product */}
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => {
                            setEditingProduct(product);
                            setProductDialogOpen(true);
                          }}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>

                        {/* Delete Product */}
                        <Button
                          size="icon"
                          variant="destructive"
                          disabled={deletingId === product._id}
                          onClick={async () => {
                            try {
                              setDeletingId(product._id);

                              await axios.delete(
                                `https://tahatradersbackend.vercel.app/api/products/${product._id}`,
                                {
                                  headers: {
                                    Authorization: `Bearer ${localStorage.getItem(
                                      "token"
                                    )}`,
                                  },
                                }
                              );

                              setProducts((prev) =>
                                prev.filter((p) => p._id !== product._id)
                              );

                              toast.success("Product deleted successfully!");
                            } catch (err: any) {
                              console.error(err);
                              toast.error(
                                err.response?.data?.message ||
                                  "Failed to delete product"
                              );
                            } finally {
                              setDeletingId(null);
                            }
                          }}
                        >
                          {deletingId === product._id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
          <Dialog open={creditDialogOpen} onOpenChange={setCreditDialogOpen}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Update Credit</DialogTitle>
              </DialogHeader>

              <div className="space-y-4 pt-2">
                <div>
                  <Label>Customer</Label>
                  <Input
                    value={selectedTransaction?.customer?.name || ""}
                    disabled
                  />
                </div>

                <div>
                  <Label>Credit Amount (Rs)</Label>
                  <Input
                    type="number"
                    value={creditAmount}
                    onChange={(e) =>
                      setCreditAmount(parseFloat(e.target.value) || 0)
                    }
                  />
                </div>

                <Button className="w-full" onClick={handleAddCredit}>
                  Update Credit
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  );
};

export default Admin;
