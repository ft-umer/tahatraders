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
  Printer,
} from "lucide-react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/authContext";
import { printBill } from "@/utils/printBill";
import { set } from "date-fns";

const Admin = ({
  defaultTab,
}: {
  defaultTab?: "orders" | "customers" | "products" | "inventory";
}) => {
  const [store, setStore] = useState({
    name: "",
    subName: "",
    phone: "",
    logo: "",
    billInfo: "",
  });

  useEffect(() => {
    const fetchStore = async () => {
      try {
        const res = await axios.get(
          "https://tahatradersbackend.vercel.app/api/store",
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          },
        );
        setStore(res.data);
      } catch {
        toast.error("Failed to load store settings");
      }
    };

    fetchStore();
  }, []);

  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState("sales");
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [creditDialogOpen, setCreditDialogOpen] = useState(false);
  const [creditAmount, setCreditAmount] = useState<number>(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);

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
  const [stockInput, setStockInput] = useState<Record<string, number>>({});
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    price: "",
    stock: "",
    unit: "",
    costPrice: "",
    image: null as File | null,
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
      setProductsLoading(true);
      const res = await axios.get(
        "https://tahatradersbackend.vercel.app/api/products",
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        },
      );
      setProducts(res.data);
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to fetch products");
    } finally {
      setProductsLoading(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      setTransactionsLoading(true);
      const res = await axios.get(
        "https://tahatradersbackend.vercel.app/api/transactions",
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        },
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
        err.response?.data?.message || "Failed to fetch transactions",
      );
      setTransactions([]);
    } finally {
      setTransactionsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchTransactions(); // <-- fetch transactions on mount
  }, []);

  const [deletingTransactionId, setDeletingTransactionId] = useState<
    string | null
  >(null);

  const handleDeleteTransaction = async (id: string) => {
    try {
      setDeletingTransactionId(id);
      const token = localStorage.getItem("token");
      await axios.delete(
        `https://tahatradersbackend.vercel.app/api/transactions/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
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
    const token = localStorage.getItem("token");
    if (!selectedTransaction?.customer) return;

    if (creditAmount <= 0) {
      toast.error("Enter valid amount");
      return;
    }

    await axios.post(
      "https://tahatradersbackend.vercel.app/api/transactions/credit",
      {
        customer: selectedTransaction.customer,
        amount: creditAmount,
      },
      { headers: { Authorization: `Bearer ${token}` } },
    );

    toast.success("Credit added");
    setCreditDialogOpen(false);
    setCreditAmount(0);
    setSelectedTransaction(null);
    fetchTransactions();
  };

  const handleAddPayment = async () => {
    const token = localStorage.getItem("token");
    if (!selectedTransaction?.customer) return;

    if (paymentAmount <= 0) {
      toast.error("Enter valid amount");
      return;
    }

    await axios.post(
      "https://tahatradersbackend.vercel.app/api/transactions/payment",
      {
        customer: selectedTransaction.customer,
        amount: paymentAmount,
        paymentMethod: "received",
      },
      { headers: { Authorization: `Bearer ${token}` } },
    );

    toast.success("Payment received");
    setPaymentDialogOpen(false);
    setPaymentAmount(0);
    setSelectedTransaction(null);
    fetchTransactions();
  };

  // Calculate running balance for each transaction
  const transactionsWithBalance = useMemo(() => {
    let balance = 0;
    return transactions
      .sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
      )
      .map((t) => {
        const debit = t.debit ?? 0;
        const credit = t.credit ?? 0;
        balance += credit - debit;
        return { ...t, balance };
      });
  }, [transactions]);

  const salesTransactions = useMemo(() => {
    return transactionsWithBalance.filter((t) => t.type === "sale");
  }, [transactionsWithBalance]);

  const filteredTransactions = useMemo(() => {
    if (!searchQuery) return salesTransactions;

    return salesTransactions.filter(
      (t) =>
        t.invoiceNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.customer.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.customer.address.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [salesTransactions, searchQuery]);

  const filteredCustomers = useMemo(() => {
    const query = searchQuery.toLowerCase();

    const customersMap = new Map(
      transactions
        .filter((t) => {
          if (!t.customer) return false;

          if (!searchQuery) return true;

          return (
            t.invoiceNo?.toLowerCase().includes(query) ||
            t.customer.phone?.toLowerCase().includes(query) ||
            t.customer.name?.toLowerCase().includes(query)
          );
        })
        .map((t) => [t.customer.phone, t.customer]),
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
        },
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
          customer.phone,
        )}`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          responseType: "blob", // treat response as binary
        },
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
          customer.phone,
        )}`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          responseType: "blob",
        },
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

  const customerBalances = useMemo(() => {
    const map = new Map<string, number>();

    transactions.forEach((t) => {
      if (!t.customer?.phone) return;

      const prev = map.get(t.customer.phone) || 0;
      const debit = t.debit || 0;
      const credit = t.credit || 0;

      map.set(t.customer.phone, prev + credit - debit);
    });

    return map;
  }, [transactions]);

  // inside Admin component

  // Update debit/credit on server + update state locally
  const updateTransactionAmount = async (id, field, value) => {
    try {
      const token = localStorage.getItem("token");
      const t = transactions.find((t) => t._id === id);

      const saleTotal = calculateTotal(t);
      const newDebit = field === "debit" ? value : (t.debit ?? 0);

      const newCredit = saleTotal - newDebit;

      const payload = {
        debit: newDebit,
        credit: newCredit,
        total: newCredit, // total is remaining balance
      };

      const res = await axios.put(
        `https://tahatradersbackend.vercel.app/api/transactions/${id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } },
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

const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  setProductForm(prev => ({
    ...prev,
    image: file,
  }));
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
        },
      );

      setProducts((prev) => [...prev, res.data]);
      setProductDialogOpen(false);
      setProductForm({
        name: "",
        category: "",
        price: "",
        stock: "",
        unit: "",
        image: null,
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
        formData.append("image", productForm.image); // must match Multer
      }

      const res = await axios.put(
        `https://tahatradersbackend.vercel.app/api/products/${editingProduct._id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      // Update local state with returned product
      setProducts((prev) =>
        prev.map((p) => (p._id === editingProduct._id ? res.data : p)),
      );

      toast.success("Product updated successfully!");
      setEditingProduct(null);
      setProductForm({
        name: "",
        category: "",
        price: "",
        stock: "",
        unit: "",
        image: null,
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
        },
      );
      setProducts((prev) =>
        prev.map((p) => (p._id === productId ? res.data : p)),
      );

      toast.success("Stock updated");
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
    const salesOnly = transactions.filter((t) => t.type === "sale");

    const sales = salesOnly.reduce((sum, t) => sum + calculateTotal(t), 0);

    return {
      totalSales: sales,
      totalOrders: salesOnly.length,
    };
  }, [transactions]);

  const [stockMovements, setStockMovements] = useState([]);

  useEffect(() => {
    axios
      .get(
        "https://tahatradersbackend.vercel.app/api/transactions/stock-movements",
      )
      .then((res) => {
        setStockMovements(res.data.movements || []);
      });
  }, []);

  const ITEMS_PER_PAGE = 5;

  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(stockMovements.length / ITEMS_PER_PAGE);

  const paginatedStockMovements = stockMovements.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  // Low stock alerts
  const lowStockProducts = products.filter((p) => p.stock <= 5);
  const outOfStockProducts = products.filter((p) => p.stock === 0);

  const lowStockOnly = lowStockProducts.filter((product) => product.stock > 0);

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
          },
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

  const getUnitLabel = (unitId: string) => {
    const unit = units.find((u) => u._id === unitId);
    return unit ? unit.name : "";
  };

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
          },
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

  const filteredProducts = useMemo(() => {
    if (!searchQuery) return products;

    const q = searchQuery.toLowerCase();

    return products.filter((t) => {
      // Find the unit object by ID
      const unitObj = units.find((u) => u._id === t.unit);
      const unitName = unitObj?.name ?? "";
      const catObj = categories.find((c) => c._id === t.category);
      const catName = catObj?.name ?? "";

      return (
        t.name?.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q) ||
        unitName.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, units]);

  const getCategoryName = (id) =>
    categories.find((c) => c._id === id)?.name || "—";

  const TabLoader = ({ text = "Loading..." }) => (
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
        <p>{text}</p>
      </div>
    </div>
  );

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
            onValueChange={(val) => {
              const map: Record<string, string> = {
                orders: "sales",
                customers: "trialBalance",
                products: "products",
                inventory: "inventory",
              };

              setActiveTab(val as any);
              navigate(`/admin?tab=${map[val]}`);
            }}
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
                <ClipboardList className="w-4 h-4" /> Cust. Trial Balance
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
                      ? "Search by Name, Phone, Invoice #"
                      : "Search by Name, Phone, Invoice #"
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64"
                />
              </div>

              {transactionsLoading ? (
                <TabLoader text="Loading transactions..." />
              ) : transactions.length === 0 ? (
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
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {filteredTransactions.map((t) => (
                      <TableRow key={t._id}>
                        <TableCell className="font-mono text-xs">
                          {`TT-${t._id.slice(0, 3)}`}
                        </TableCell>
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
                                }`,
                            )
                            .join(", ")}
                        </TableCell>
                        <TableCell>{t.paymentMethod}</TableCell>
                        <TableCell className="text-right font-bold">
                          Rs {t.total.toFixed(2)}
                        </TableCell>
                        <TableCell className="flex gap-2">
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

                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!store.name}
                            onClick={() =>
                              printBill({
                                items: t.items,
                                transactionId: t._id,
                                transactionTotal: t.total,
                                paymentMethod: t.paymentMethod,
                                cash: t.cash,
                                online: t.online,
                                credit: t.credit,
                                storeName: store.name,
                                storeSubName: store.subName,
                                storePhone: store.phone,
                                storeLogo: store.logo,
                                billInfo: store.billInfo,
                                customerName: t.customer?.name || "Customer",
                                customerPhone: t.customer?.phone || "",
                                date: new Date(t.createdAt),
                                time: new Date(t.createdAt),
                              })
                            }
                          >
                            <Printer className="w-4 h-4" />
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
                    activeTab === "customers"
                      ? "Search by Name, Phone, Invoice #"
                      : "Search by Name, Phone, Invoice #"
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64"
                />
              </div>

              {transactionsLoading ? (
                <TabLoader text="Loading customers..." />
              ) : filteredCustomers.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No customers yet
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Phone</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Balance</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {filteredCustomers.map((customer) => (
                      <TableRow key={customer.phone}>
                        <TableCell>{customer.phone}</TableCell>
                        <TableCell>{customer.name}</TableCell>

                        {/* Balance */}
                        <TableCell className="font-bold">
                          {(() => {
                            const bal =
                              customerBalances.get(customer.phone) || 0;
                            return bal > 0 ? (
                              <span className="text-red-600">
                                ({bal.toFixed(2)})
                              </span>
                            ) : (
                              <span className="text-green-600">
                                {Math.abs(bal).toFixed(2)}
                              </span>
                            );
                          })()}
                        </TableCell>

                        <TableCell className="flex gap-2">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => sendLedger({ customer })}
                          >
                            <ClipboardList className="w-4 h-4 mr-1" /> Send
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => previewLedger(customer)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>

                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => downloadLedger(customer)}
                          >
                            <ArrowDown className="w-4 h-4 mr-1" /> Download
                          </Button>

                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedTransaction({
                                customer,
                                invoiceNo: null,
                              } as any);
                              setCreditDialogOpen(true);
                            }}
                          >
                            Add Credit
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedTransaction({
                                customer,
                                invoiceNo: null,
                              } as any);
                              setPaymentDialogOpen(true);
                            }}
                          >
                            Add Payment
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
              className="bg-card rounded-lg border p-6 space-y-8"
            >
              {/* Header */}
              <div>
                <h2 className="text-xl font-semibold">Inventory Overview</h2>
                <p className="text-sm text-muted-foreground">
                  Stock status and recent inventory activity
                </p>
              </div>

              {/* ================= LOW / OUT OF STOCK ================= */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Low Stock */}
                <div className="rounded-lg border p-4">
                  <h3 className="font-medium mb-3 text-warning">
                    Low Stock Products
                    <span className="ml-2 text-xs text-muted-foreground">
                      ({lowStockOnly.length})
                    </span>
                  </h3>

                  {lowStockOnly.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No low stock products.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {lowStockOnly.map((product) => (
                        <div
                          key={product._id}
                          className="flex items-center justify-between rounded-md border px-3 py-2"
                        >
                          <span className="text-sm font-medium">
                            {product.name}
                          </span>

                          <span className="text-xs font-semibold px-2 py-1 rounded bg-warning/20 text-warning">
                            {product.stock} {getUnitLabel(product.unit)} LEFT
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Out of Stock */}
                <div className="rounded-lg border p-4">
                  <h3 className="font-medium mb-3 text-destructive">
                    Out of Stock Products
                    <span className="ml-2 text-xs text-muted-foreground">
                      ({outOfStockProducts.length})
                    </span>
                  </h3>

                  {outOfStockProducts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No products are out of stock.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {outOfStockProducts.map((product) => (
                        <div
                          key={product._id}
                          className="flex items-center justify-between rounded-md border px-3 py-2 bg-destructive/10"
                        >
                          <span className="text-sm font-medium">
                            {product.name}
                          </span>

                          <span className="text-xs font-semibold text-destructive">
                            OUT
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ================= STOCK MOVEMENTS ================= */}
              <div className="rounded-lg border p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">Recent Stock Movements</h3>
                  <span className="text-xs text-muted-foreground">
                    Last {stockMovements.length} entries
                  </span>
                </div>

                {stockMovements.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No stock activity recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="border-b bg-muted/40 text-left">
                          <th className="px-3 py-2 font-medium">Product</th>
                          <th className="px-3 py-2 font-medium">Invoice</th>
                          <th className="px-3 py-2 font-medium">Type</th>
                          <th className="px-3 py-2 font-medium">Quantity</th>
                          <th className="px-3 py-2 font-medium">Date</th>
                        </tr>
                      </thead>

                      <tbody>
                        {paginatedStockMovements.map((move, idx) => (
                          <tr
                            key={idx}
                            className="border-b last:border-0 hover:bg-muted/50 transition"
                          >
                            {/* Product */}
                            <td className="px-3 py-2 font-medium">
                              {move.product}
                            </td>

                            {/* Invoice */}
                            <td className="px-3 py-2 text-muted-foreground">
                              {move.invoiceNo || "N/A"}
                            </td>

                            {/* Type */}
                            <td className="px-3 py-2">
                              <span
                                className={`text-xs font-semibold px-2 py-1 rounded ${
                                  move.type === "sale"
                                    ? "bg-destructive/20 text-destructive"
                                    : "bg-green-500/20 text-green-600"
                                }`}
                              >
                                {move.type.toUpperCase()}
                              </span>
                            </td>

                            {/* Quantity */}
                            <td
                              className={`px-3 py-2 font-bold ${
                                move.quantity < 0
                                  ? "text-destructive"
                                  : "text-green-600"
                              }`}
                            >
                              {move.quantity > 0
                                ? `+${move.quantity} ${move.unit}`
                                : `${move.quantity} ${move.unit}`}
                            </td>

                            {/* Date */}
                            <td className="px-3 py-2 text-xs text-muted-foreground">
                              {new Date(move.date).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {/* ================= PAGINATION ================= */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between mt-4">
                        {/* INFO */}
                        <p className="text-xs text-muted-foreground">
                          Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                          {Math.min(
                            currentPage * ITEMS_PER_PAGE,
                            stockMovements.length,
                          )}{" "}
                          of {stockMovements.length}
                        </p>

                        {/* CONTROLS */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => goToPage(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="px-3 py-1 text-xs border rounded disabled:opacity-50"
                          >
                            Prev
                          </button>

                          {(() => {
                            const buttons: (number | string)[] = [];
                            const maxVisible = 3;

                            if (totalPages <= maxVisible) {
                              // Show all pages if totalPages <= maxVisible
                              for (let page = 1; page <= totalPages; page++) {
                                buttons.push(page);
                              }
                            } else {
                              // More than maxVisible pages
                              if (currentPage <= 2) {
                                // If current page is at the start
                                buttons.push(1, 2, 3, "...", totalPages);
                              } else if (currentPage >= totalPages - 1) {
                                // If current page is at the end
                                buttons.push(
                                  1,
                                  "...",
                                  totalPages - 2,
                                  totalPages - 1,
                                  totalPages,
                                );
                              } else {
                                // Current page is somewhere in the middle
                                buttons.push(
                                  1,
                                  "...",
                                  currentPage,
                                  "...",
                                  totalPages,
                                );
                              }
                            }

                            return buttons.map((page, index) => (
                              <button
                                key={index}
                                onClick={() =>
                                  typeof page === "number" && goToPage(page)
                                }
                                className={`px-3 py-1 text-xs border rounded ${
                                  currentPage === page
                                    ? "bg-primary text-primary-foreground"
                                    : "hover:bg-muted"
                                }`}
                                disabled={page === "..."}
                              >
                                {page}
                              </button>
                            ));
                          })()}

                          <button
                            onClick={() => goToPage(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className="px-3 py-1 text-xs border rounded disabled:opacity-50"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent
              value="products"
              className="bg-card rounded-lg border p-4"
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Product Management</h2>
                <div className="mb-4 flex justify-end">
                  <Input
                    placeholder={
                      activeTab === "products"
                        ? "Search by Name, Category"
                        : "Search by Name, Category"
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-64"
                  />
                </div>
                <Dialog
                  open={productDialogOpen}
                  onOpenChange={setProductDialogOpen}
                >
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="w-4 h-4 mr-2" /> Add Product
                    </Button>
                  </DialogTrigger>
                  <DialogContent  className="max-h-[90vh] overflow-y-scroll">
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
                                    stock: parseFloat(e.target.value),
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
                        <Label>Product Image (max 5 mb)</Label>
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                        />

                        {/* Existing image (edit mode) */}
                        {editingProduct?.image && !productForm.image && (
                          <img
                            src={editingProduct.image}
                            className="w-32 h-32 object-cover rounded-md mt-2"
                          />
                        )}

                        {/* New selected image */}
                        {productForm.image && (
                          <img
                            src={URL.createObjectURL(productForm.image)}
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
                  {filteredProducts.map((product) => (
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
                          value={stockInput[product._id] ?? product.stock}
                          className="w-20 ml-auto text-right"
                          min={0}
                          onChange={(e) =>
                            setStockInput((prev) => ({
                              ...prev,
                              [product._id]: Number(e.target.value),
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleUpdateStock(
                                product._id,
                                stockInput[product._id] ?? product.stock,
                              );
                            }
                          }}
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
                                      "token",
                                    )}`,
                                  },
                                },
                              );

                              setProducts((prev) =>
                                prev.filter((p) => p._id !== product._id),
                              );

                              toast.success("Product deleted successfully!");
                            } catch (err: any) {
                              console.error(err);
                              toast.error(
                                err.response?.data?.message ||
                                  "Failed to delete product",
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
                <DialogTitle>Add Customer Credit</DialogTitle>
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

          <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Add Customer Payment</DialogTitle>
              </DialogHeader>

              <div className="space-y-4 pt-2">
                <div>
                  <Label>Invoice</Label>
                  <Input
                    value={selectedTransaction?.invoiceNo || ""}
                    disabled
                  />
                </div>

                <div>
                  <Label>Payment Amount (Rs)</Label>
                  <Input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) =>
                      setPaymentAmount(parseFloat(e.target.value) || 0)
                    }
                  />
                </div>

                <Button className="w-full" onClick={handleAddPayment}>
                  Receive Payment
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
