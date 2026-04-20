import { useState, useMemo, useEffect, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import axios from "axios";
import { CategorySidebar } from "@/components/pos/CategorySidebar";
import { ProductGrid } from "@/components/pos/ProductGrid";
import { Cart } from "@/components/pos/Cart";
import { CheckoutDialog } from "@/components/pos/CheckoutDialog";
import { BarcodeScanner } from "@/components/pos/BarcodeScanner";
import { categories } from "@/data/products";
import {
  CartItem,
  Product,
  PaymentMethod,
  Transaction,
  Customer,
} from "@/types/pos";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Plus, Settings } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggles";
import Customers from "./Customers";
import { DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Dialog, DialogTitle, DialogTrigger } from "@radix-ui/react-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "recharts";

const Index = () => {
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get("tab"); // read ?tab=customers
    if (tab) {
      setSelectedCategory(tab); // automatically show the correct tab
    }
  }, [location.search]);
  const [selectedCategory, setSelectedCategory] = useState("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lastPaymentMethod, setLastPaymentMethod] =
    useState<PaymentMethod>("online");
  const [transactionId, setTransactionId] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [openAddCustomerDialog, setOpenAddCustomerDialog] = useState(false);
  const [cash, setCash] = useState(0);
  const [online, setOnline] = useState(0);
  const [credit, setCredit] = useState(0);

  // Product Management
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    price: "",
    costPrice: "",
    stock: "",
    unit: "",
    image: "",
    sku: "",
  });
  const [products, setProducts] = useState<Product[]>([]);
  // NEW: Customers state
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

useEffect(() => {
  if (customers.length && !selectedCustomerId) {
    const walkIn = customers.find((c) => c.role === "walkIn");
    if (walkIn) {
      setSelectedCustomerId(walkIn._id);
      setCustomerSearch(`${walkIn.name} (${walkIn.phone})`);
    }
  }
}, [customers, selectedCustomerId]);


useEffect(() => {
  if (customers.length === 0) return;

  // Only restore Walk-In if input is empty
  if (customerSearch.trim() === "" || !selectedCustomerId) {
    const walkIn = customers.find((c) => c.role === "walkIn");
    
  }
}, [customers, customerSearch, selectedCustomerId]);

  // Fetch products from backend
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        const res = await axios.get(
          "https://tahatradersbackend.vercel.app/api/products",
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        setProducts(res.data);
      } catch (err) {
        console.error(err);
        toast.error("Failed to fetch products");
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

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
      formData.append("costPrice", productForm.costPrice);
      formData.append("price", productForm.price);
      formData.append("stock", productForm.stock);
      formData.append("unit", productForm.unit);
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
        unit: "",
        costPrice: "",
        stock: "",
        image: "",
        sku: "",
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
        costPrice: "",
        unit: "",
        stock: "",
        image: "",
        sku: "",
      });
      setProductDialogOpen(false);
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to update product");
    } finally {
      setSaving(false);
    }
  };

  // Filter products based on category and search
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "dashboard" ||
        product.category === selectedCategory;
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.sku?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery, products]);

  const currentCategoryName =
    categories.find((c) => c.id === selectedCategory)?.name || "All Items";
  const addToCart = useCallback(
    (product: Product) => {
      if (!selectedCustomerId) {
        toast.error("Please select a customer first");
        return;
      }

      setCartItems((prev) => {
        const existing = prev.find((item) => item.product._id === product._id);
        if (existing) {
          if (existing.quantity >= product.stock) {
            toast.error("Not enough stock available");
            return prev;
          }
          return prev.map((item) =>
            item.product._id === product._id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          );
        }
        return [...prev, { product, quantity: 1 }];
      });

      toast.success(`Added ${product.name}`, { duration: 1000 });
    },
    [selectedCustomerId],
  ); // ✅ Make sure dependency includes selectedCustomerId

  // Barcode scanner handler
  const handleBarcodeScan = useCallback(
    (barcode: string) => {
      const product = products.find(
        (p) =>
          p.sku?.toLowerCase() === barcode.toLowerCase() || p.id === barcode,
      );

      if (product) {
        addToCart(product);
      } else {
        toast.error(`Product not found: ${barcode}`);
      }
    },
    [products, addToCart],
  );

  // USB barcode scanner listener
  useEffect(() => {
    let buffer = "";
    let lastKeyTime = 0;

    const handleKeyPress = (e: KeyboardEvent) => {
      const now = Date.now();
      if (now - lastKeyTime > 100) buffer = "";
      lastKeyTime = now;

      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      if (e.key === "Enter" && buffer.length > 0) {
        handleBarcodeScan(buffer);
        buffer = "";
        e.preventDefault();
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };

    window.addEventListener("keypress", handleKeyPress);
    return () => window.removeEventListener("keypress", handleKeyPress);
  }, [handleBarcodeScan]);

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.product._id === productId ? { ...item, quantity } : item,
      ),
    );
  };

  const removeItem = (productId: string) => {
    setCartItems((prev) =>
      prev.filter((item) => item.product._id !== productId),
    );
    toast.info("Item removed", { duration: 1000 });
  };

  const clearCart = () => {
    setCartItems([]);
    toast.info("Cart cleared");
  };

  const handleUpdateTotal = (productId: string, total: number) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.product._id === productId ? { ...item, customTotal: total } : item,
      ),
    );
  };

  const [walkInCustomer, setWalkInCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get("https://tahatradersbackend.vercel.app/api/customers", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCustomers(res.data);

        // fetch Walk-In
        const walkInRes = await axios.get(
          "https://tahatradersbackend.vercel.app/api/customers/walkin",
          { headers: { Authorization: `Bearer ${token}` } },
        );

        if (walkInRes.data) {
          setWalkInCustomer(walkInRes.data);

          // Only set default if nothing selected
          if (!selectedCustomerId) {
            setSelectedCustomerId(walkInRes.data._id);
            setCustomerSearch(
              `${walkInRes.data.name} (${walkInRes.data.phone})`,
            );
          }
        }
      } catch (err) {
        console.error(err);
        toast.error("Failed to fetch customers");
      }
    };
    fetchCustomers();
  }, []);

  const selectedCustomer =
    customers.find((c) => c._id === selectedCustomerId) || walkInCustomer;

  // Checkout
  const handleCheckout = async (payment: {
    method: "cash" | "online" | "credit" | "split";
    cash?: number;
    online?: number;
    credit?: number;
  }) => {
    if (!selectedCustomerId || cartItems.length === 0) {
      toast.error("Customer or cart missing");
      return;
    }

    const customer =  customers.find((c) => c._id === selectedCustomerId) || walkInCustomer;
    if (!customer) return toast.error("Customer not found");


    try {
      const token = localStorage.getItem("token");

      const total = cartItems.reduce(
        (sum, item) =>
          sum + (item.customTotal ?? item.product.price * item.quantity),
        0,
      );

      const payload: any = {
        items: cartItems.map((item) => ({
          product: item.product._id,
          quantity: item.quantity,
          price:
            item.customTotal !== undefined
              ? item.customTotal / item.quantity
              : item.product.price,
          total: item.customTotal ?? item.product.price * item.quantity,
        })),
        total,
        customer: {
          id: customer._id,
          name: customer.name,
          phone: customer.phone,
          address: customer.address || "",
        },
        paymentMethod: payment.method,
        cash: 0,
        online: 0,
        credit: 0,
      };
      setCash(payload.cash || 0);
      setOnline(payload.online || 0);
      setCredit(payload.credit || 0);

      // ✅ SINGLE PAYMENT
      if (payment.method === "cash") {
        payload.cash = total;
      } else if (payment.method === "online") {
        payload.online = total;
      } else if (payment.method === "credit") {
        payload.credit = total;
      }

      // ✅ SPLIT PAYMENT
      if (payment.method === "split") {
        payload.cash = payment.cash || 0;
        payload.online = payment.online || 0;
        payload.credit = payment.credit || 0;
      }

      const res = await axios.post(
        "https://tahatradersbackend.vercel.app/api/transactions",
        payload,
        { headers: { Authorization: `Bearer ${token}` } },
      );

      setTransactionId(res.data.transaction._id);
      setLastPaymentMethod(payment.method);
      setCheckoutOpen(true);

      toast.success("Transaction saved successfully");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save transaction");
    }
  };

  const handleCloseCheckout = () => {
    setCheckoutOpen(false);
    setCartItems([]);
  };

  return (
    <div className="pos-grid">
      <CategorySidebar
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        handleBarcodeScan={handleBarcodeScan} // pass scanner callback
      />
      <main className="flex flex-col h-screen overflow-hidden bg-background">
        <div className="flex-1 overflow-auto">
          {selectedCategory === "dashboard" && (
            <ProductGrid
              products={filteredProducts}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onAddToCart={addToCart}
              categoryName={currentCategoryName}
              handleBarcodeScan={handleBarcodeScan}
              // Customers props
              customers={customers}
              customerSearch={customerSearch}
              setCustomerSearch={setCustomerSearch}
              selectedCustomerId={selectedCustomerId}
              setSelectedCustomerId={setSelectedCustomerId}
              openAddCustomerDialog={openAddCustomerDialog}
              setOpenAddCustomerDialog={setOpenAddCustomerDialog}
              showCustomerDropdown={showCustomerDropdown}
              setShowCustomerDropdown={setShowCustomerDropdown}
              // Product Dialog props
              productDialogOpen={productDialogOpen}
              setProductDialogOpen={setProductDialogOpen}
              productForm={productForm}
              setProductForm={setProductForm}
              editingProduct={editingProduct}
              setEditingProduct={setEditingProduct}
              handleAddProduct={handleAddProduct}
              handleSaveProduct={handleSaveProduct}
              handleImageUpload={handleImageUpload}
              saving={saving} // ✅ ADD THIS
              loadingProducts={loading}
            />
          )}

          <div
            className={`${
              selectedCategory === "customers" ? "block" : "hidden"
            }`}
          >
            <Customers
              openAddDialog={openAddCustomerDialog}
              setOpenAddDialog={setOpenAddCustomerDialog}
              onCustomerAdded={(c) => {
                setCustomers((prev) => [...prev, c]);
                setCustomerSearch(`${c.name} (${c.phone})`);
                toast.success("Customer added");
                setOpenAddCustomerDialog(false);
              }}
              onCustomerUpdated={(c) => {
                setCustomers((prev) =>
                  prev.map((x) => (x._id === c._id ? c : x)),
                );
              }}
              onCustomerDeleted={(id) => {
                setCustomers((prev) => prev.filter((x) => x._id !== id));
              }}
            />
          </div>
        </div>
      </main>
      {selectedCategory === "dashboard" && (
        <>
          <Cart
            items={cartItems}
            onUpdateQuantity={updateQuantity}
            onRemoveItem={removeItem}
            onClearCart={clearCart}
            onCheckout={handleCheckout}
            onUpdateTotal={handleUpdateTotal} // ✅ CORRECT
            mode="sale"
          />
          {selectedCategory === "dashboard" &&
            selectedCustomer &&
            transactionId && (
              <CheckoutDialog
                open={checkoutOpen}
                onClose={handleCloseCheckout}
                items={cartItems}
                customerName={selectedCustomer.name}
                customerPhone={selectedCustomer.phone}
                customerAddress={selectedCustomer.address}
                paymentMethod={lastPaymentMethod}
                cash={cash}
                online={online}
                credit={credit}
                transactionId={transactionId}
                mode="sale"
              />
            )}
        </>
      )}
    </div>
  );
};

export default Index;
