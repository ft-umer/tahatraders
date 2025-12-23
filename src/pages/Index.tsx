import { useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import { CategorySidebar } from '@/components/pos/CategorySidebar';
import { ProductGrid } from '@/components/pos/ProductGrid';
import { Cart } from '@/components/pos/Cart';
import { CheckoutDialog } from '@/components/pos/CheckoutDialog';
import { BarcodeScanner } from '@/components/pos/BarcodeScanner';
import { categories } from '@/data/products';
import { CartItem, Product, PaymentMethod, Transaction, Customer } from '@/types/pos';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Plus, Settings } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggles';
import Customers from './Customers';
import { DialogContent, DialogHeader } from '@/components/ui/dialog';
import { Dialog, DialogTitle, DialogTrigger } from '@radix-ui/react-dialog';
import { Input } from '@/components/ui/input';
import { Label } from 'recharts';

const Index = () => {
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');  // read ?tab=customers
    if (tab) {
      setSelectedCategory(tab); // automatically show the correct tab
    }
  }, [location.search]);
  const [selectedCategory, setSelectedCategory] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lastPaymentMethod, setLastPaymentMethod] = useState<PaymentMethod>('online');
  const [transactionId, setTransactionId] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [openAddCustomerDialog, setOpenAddCustomerDialog] = useState(false);

  // Product Management
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    price: "",
    stock: "",
    image: "",
    sku: ""
  });
  const [products, setProducts] = useState<Product[]>([]);
  // NEW: Customers state
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerSearch, setCustomerSearch] = useState("");

  useEffect(() => {
    const match = customers.find(c =>
      `${c.name} (${c.phone})`.toLowerCase() === customerSearch.toLowerCase()
    );

    if (!match) {
      // if input empty OR input does not match any customer, clear selection
      setSelectedCustomerId("");
    }
  }, [customerSearch, customers]);

  const filteredCustomerList = useMemo(() => {
    return customers.filter(c =>
      c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.phone.includes(customerSearch)
    );
  }, [customerSearch, customers]);


  const selectedCustomer = customers.find(c => c._id === selectedCustomerId);


  // Fetch products from backend
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get('https://hb-backend-black.vercel.app/api/products', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProducts(res.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to fetch products');
      }
    };
    fetchProducts();
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProductForm(prev => ({ ...prev, image: file }));
  };


  const handleAddProduct = async () => {
    if (!productForm.name || !productForm.price || !productForm.stock) {
      toast.error("All fields are required");
      return;
    }

    try {
      const formData = new FormData();
      formData.append('name', productForm.name);
      formData.append('category', productForm.category || 'general');
      formData.append('price', productForm.price);
      formData.append('stock', productForm.stock);
      formData.append('sku', productForm.sku);

      // **Important:** key must match backend Multer field
      if (productForm.image) {
        formData.append("image", productForm.image); // backend expects "file"
      }

      const res = await axios.post('https://hb-backend-black.vercel.app/api/products', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      setProducts(prev => [...prev, res.data]);
      setProductDialogOpen(false);
      setProductForm({ name: "", category: "", price: "", stock: "", image: "", sku: "" });
      toast.success("Product added successfully!");
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to add product');
    }
  };

  const handleSaveProduct = async () => {
    if (!editingProduct) return;

    try {
      const formData = new FormData();
      formData.append("name", editingProduct.name);
      formData.append("category", editingProduct.category);
      formData.append("price", editingProduct.price.toString());
      formData.append("stock", editingProduct.stock.toString());
      formData.append("sku", editingProduct.sku);

      if (productForm.image) {
        formData.append("file", productForm.image); // must match Multer
      }

      const res = await axios.put(
        `https://hb-backend-black.vercel.app/api/products/${editingProduct._id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      // Update local state with returned product
      setProducts(prev =>
        prev.map(p => (p._id === editingProduct._id ? res.data : p))
      );

      toast.success("Product updated successfully!");
      setEditingProduct(null);
      setProductForm({ name: "", category: "", price: "", stock: "", image: "", sku: "" });
      setProductDialogOpen(false);
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to update product");
    }
  };

  // Filter products based on category and search
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory = selectedCategory === 'dashboard' || product.category === selectedCategory;
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.sku?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery, products]);

  const currentCategoryName = categories.find(c => c.id === selectedCategory)?.name || 'All Items';
  const addToCart = useCallback((product: Product) => {
    if (!selectedCustomerId) {
      toast.error("Please select a customer first");
      return;
    }

    setCartItems(prev => {
      const existing = prev.find(item => item.product._id === product._id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast.error('Not enough stock available');
          return prev;
        }
        return prev.map(item =>
          item.product._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });

    toast.success(`Added ${product.name}`, { duration: 1000 });
  }, [selectedCustomerId]); // ✅ Make sure dependency includes selectedCustomerId


  // Barcode scanner handler
  const handleBarcodeScan = useCallback((barcode: string) => {
    const product = products.find(p =>
      p.sku?.toLowerCase() === barcode.toLowerCase() ||
      p.id === barcode
    );

    if (product) {
      addToCart(product);
    } else {
      toast.error(`Product not found: ${barcode}`);
    }
  }, [products, addToCart]);

  // USB barcode scanner listener
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = 0;

    const handleKeyPress = (e: KeyboardEvent) => {
      const now = Date.now();
      if (now - lastKeyTime > 100) buffer = '';
      lastKeyTime = now;

      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Enter' && buffer.length > 0) {
        handleBarcodeScan(buffer);
        buffer = '';
        e.preventDefault();
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };

    window.addEventListener('keypress', handleKeyPress);
    return () => window.removeEventListener('keypress', handleKeyPress);
  }, [handleBarcodeScan]);

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.product._id === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product._id !== productId));
    toast.info('Item removed', { duration: 1000 });
  };

  const clearCart = () => {
    setCartItems([]);
    toast.info('Cart cleared');
  };

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(
          'https://hb-backend-black.vercel.app/api/customers',
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setCustomers(res.data);

        // ✅ Auto-select "Walk In" customer
        const walkInCustomer = res.data.find(
          (c) => c.name.toLowerCase() === 'walk in'
        );

        if (walkInCustomer) {
          setSelectedCustomerId(walkInCustomer._id);
          setCustomerSearch(`${walkInCustomer.name} (${walkInCustomer.phone})`);
        }
      } catch (err) {
        console.error(err);
        toast.error('Failed to fetch customers');
      }
    };

    fetchCustomers();
  }, []);


  // Checkout
  const handleCheckout = async (paymentMethod: PaymentMethod) => {
    if (!selectedCustomerId || cartItems.length === 0) {
      toast.error('Customer or cart missing');
      return;
    }

    const customer = customers.find(c => c._id === selectedCustomerId);
    if (!customer) return toast.error('Customer not found');

    // Deduct stock locally
    setProducts(prev => prev.map(product => {
      const cartItem = cartItems.find(item => item.product._id === product._id);
      return cartItem ? { ...product, stock: product.stock - cartItem.quantity } : product;
    }));

    try {
      const token = localStorage.getItem('token');
      const transactionPayload = {
        items: cartItems.map(item => ({
          product: item.product._id,
          quantity: item.quantity
        })),
        total: cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
        paymentMethod,
        customer: {
          id: customer._id,
          name: customer.name,
          phone: customer.phone,
          address: customer.address || ''
        }
      };

      const res = await axios.post('https://hb-backend-black.vercel.app/api/transactions', transactionPayload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // ✅ Only after backend responds
      setTransactionId(res.data.transaction._id);

      setLastPaymentMethod(paymentMethod);
      setCheckoutOpen(true);

      toast.success('Transaction saved successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save transaction');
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

          {selectedCategory === 'dashboard' && (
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
            />


          )}



          <div className={`${selectedCategory === "customers" ? "block" : "hidden"}`}>
            <Customers
              openAddDialog={openAddCustomerDialog}
              setOpenAddDialog={setOpenAddCustomerDialog}
              onCustomerAdded={(c) => {
                setCustomers(prev => [...prev, c]);
                setCustomerSearch(`${c.name} (${c.phone})`);
                toast.success("Customer added");
                setOpenAddCustomerDialog(false);
              }}
              onCustomerUpdated={(c) => {
                setCustomers(prev => prev.map(x => x._id === c._id ? c : x));
              }}
              onCustomerDeleted={(id) => {
                setCustomers(prev => prev.filter(x => x._id !== id));
              }}
            />
          </div>



        </div>


      </main>
      {selectedCategory === 'dashboard' && (
        <><Cart
          items={cartItems}
          onUpdateQuantity={updateQuantity}
          onRemoveItem={removeItem}
          onClearCart={clearCart}
          onCheckout={handleCheckout}
          mode='sale' />
          {selectedCategory === 'dashboard' && selectedCustomer && transactionId && (
            <CheckoutDialog
              open={checkoutOpen}
              onClose={handleCloseCheckout}
              items={cartItems}
              customerName={selectedCustomer.name}
              customerPhone={selectedCustomer.phone}
              customerAddress={selectedCustomer.address}
              paymentMethod={lastPaymentMethod}
              transactionId={transactionId}
              mode='sale'
            />
          )}
        </>
      )}
    </div>
  );
};

export default Index;
