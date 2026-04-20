import { Customer, Product } from "@/types/pos";
import { ProductCard } from "./ProductCard";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useEffect, useMemo, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { Button } from "../ui/button";
import { BarcodeScanner } from "./BarcodeScanner";
import axios from "axios";

interface ProductGridProps {
  products: Product[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAddToCart: (product: Product) => void;
  categoryName: string;
  handleBarcodeScan: (barcode: string) => void;
  // ✅ New props for customers
  customers: Customer[];
  customerSearch: string;
  setCustomerSearch: (val: string) => void;
  selectedCustomerId: string;
  setSelectedCustomerId: (id: string) => void;
  openAddCustomerDialog: boolean;
  setOpenAddCustomerDialog: (open: boolean) => void;
  showCustomerDropdown: boolean;
  setShowCustomerDropdown: (show: boolean) => void;
  productDialogOpen: boolean;
  setProductDialogOpen: (open: boolean) => void;
  productForm: any;
  setProductForm: (form: any) => void;
  editingProduct: any;
  setEditingProduct: (p: any) => void;
  handleAddProduct: () => void;
  handleSaveProduct: () => void;
  handleImageUpload: (e: any) => void;
  saving: boolean;
  loadingProducts?: boolean;
}

export function ProductGrid({
  products,
  searchQuery,
  onSearchChange,
  onAddToCart,
  categoryName,
  loadingProducts,
  // ✅ New props for customers
  customers,
  customerSearch,
  setCustomerSearch,
  selectedCustomerId,
  setSelectedCustomerId,
  openAddCustomerDialog,
  setOpenAddCustomerDialog,
  showCustomerDropdown,
  setShowCustomerDropdown,
  productDialogOpen,
  setProductDialogOpen,
  productForm,
  setProductForm,
  editingProduct,
  setEditingProduct,
  handleAddProduct,
  handleSaveProduct,
  handleImageUpload,
  handleBarcodeScan,
  saving,
}: ProductGridProps) {
  const [categories, setCategories] = useState([]);
  const [units, setUnits] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const token = localStorage.getItem("token");

        const [catRes, unitRes] = await Promise.all([
          axios.get("https://tahatradersbackend.vercel.app/api/categories", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get("https://tahatradersbackend.vercel.app/api/units", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        setCategories(catRes.data);
        setUnits(unitRes.data);
      } catch (err) {
        console.error("Failed to load categories/units");
      } finally {
        setLoadingMeta(false);
      }
    };

    fetchMeta();
  }, []);

 // Auto-select Walk-In once when customers load
  useEffect(() => {
    if (customers.length && !selectedCustomerId) {
      const walkIn = customers.find((c) => c.role === "walkIn");
      if (walkIn) {
        setSelectedCustomerId(walkIn._id);
        setCustomerSearch(`${walkIn.name} (${walkIn.phone})`);
      }
    }
  }, [customers, selectedCustomerId, setSelectedCustomerId, setCustomerSearch]);

  const filteredCustomerList = useMemo(() => {
    return customers
      .filter((c) => c.role === "customer") // hide walk-in
      .filter(
        (c) =>
          c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
          c.phone.includes(customerSearch),
      );
  }, [customerSearch, customers]);
  
  

  return (
    <main className="flex flex-col h-full bg-background">
      {/* Header */}
      <header className="p-4 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              {categoryName}
            </h2>
            <p className="text-sm text-muted-foreground">
              {products.length} items
            </p>
          </div>

          <div className="relative w-64">
            <div className="flex items-center">
              {/* Customer search + dropdown */}
              <div className="relative w-52">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  className="pl-10 w-full border rounded-tl-md rounded-bl-md bg-secondary px-2 py-1"
                  placeholder="Search customers..."
                  value={customerSearch}
                  onFocus={() => {
                    setShowCustomerDropdown(true);
                  }}
                  onChange={(e) => {
                    setCustomerSearch(e.target.value);
                    // Only reset selection if the typed value does not match Walk In
                    const walkInCustomer = customers.find(
                      (c) => c.name.toLowerCase() === "walk in"
                    );
                    if (
                      !walkInCustomer ||
                      e.target.value.toLowerCase() !==
                        `${walkInCustomer.name} (${walkInCustomer.phone})`.toLowerCase()
                    ) {
                      setSelectedCustomerId("");
                    }
                    setShowCustomerDropdown(true);
                  }}
                  onBlur={() => {
                    setTimeout(() => setShowCustomerDropdown(false), 150);
                  }}
                />

                {showCustomerDropdown &&
                  customerSearch.trim().length > 0 &&
                  !selectedCustomerId &&
                  filteredCustomerList.length > 0 && (
                    <div className="absolute top-full left-0 w-full bg-white border z-50 max-h-48 overflow-auto">
                      {filteredCustomerList.map((c) => (
                        <div
                          key={c._id}
                          className="px-2 py-1 cursor-pointer hover:bg-gray-200"
                          onMouseDown={(e) => {
                            e.preventDefault(); // ⬅️ stops focus loss
                            setSelectedCustomerId(c._id);
                            setCustomerSearch(`${c.name} (${c.phone})`);
                            setShowCustomerDropdown(false);
                          }}
                        >
                          {c.name} ({c.phone})
                        </div>
                      ))}
                    </div>
                  )}
              </div>

              {/* C+ Input to add new customer */}
              <input
                type="text"
                placeholder="C+"
                className="w-12 h-9 text-center border rounded-tr-md rounded-br-md bg-primary placeholder:text-primary-foreground cursor-pointer"
                onFocus={() => setOpenAddCustomerDialog(true)}
                readOnly
              />
            </div>
          </div>

          {/* Search */}
          <div className="flex items-center">
            {/* Product Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-10 bg-secondary rounded-tl-md rounded-bl-md border-border h-9 w-full"
              />
            </div>

            {/* P+ Input to open Add Product Dialog */}
            <input
              type="text"
              placeholder="P+"
              className="w-12 h-9 text-center border rounded-tr-md rounded-br-md bg-primary placeholder:text-primary-foreground cursor-pointer"
              onFocus={() => {
                setProductDialogOpen(true); // Open the product dialog
                setEditingProduct(null); // Reset editing state
                setProductForm({
                  // Reset form
                  name: "",
                  category: "",
                  price: "",
                  costPrice: "",
                  unit: "",
                  stock: "",
                  image: "",
                  sku: "",
                });
              }}
              readOnly
            />

            <BarcodeScanner onScan={handleBarcodeScan} />
          </div>
        </div>
        <div className="ml-2">
          <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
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
                      editingProduct ? editingProduct.sku : productForm.sku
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
                      editingProduct ? editingProduct.name : productForm.name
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
                <div>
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
                    disabled={loadingMeta}
                  >
                    <option value="">
                      {loadingMeta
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

                  <div>
                    <Label>Unit</Label>
                    <select
                      className="w-full bg-background text-foreground border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                      value={
                        editingProduct ? editingProduct.unit : productForm.unit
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
                      disabled={loadingMeta}
                    >
                      <option value="">
                        {loadingMeta ? "Loading units..." : "Select Unit"}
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
                  disabled={saving}
                  onClick={
                    editingProduct ? handleSaveProduct : handleAddProduct
                  }
                >
                  {saving
                    ? editingProduct
                      ? "Saving..."
                      : "Adding..."
                    : editingProduct
                    ? "Save Changes"
                    : "Add Product"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Product Grid */}
      <div className="flex-1 overflow-auto p-4">
        <div className="flex-1 overflow-auto p-4">
          {loadingProducts ? (
            <div className="flex items-center justify-center h-64">
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <svg
                  className="animate-spin h-8 w-8"
                  viewBox="0 0 24 24"
                  fill="none"
                >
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
                <p>Loading products...</p>
              </div>
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {products.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <Search className="w-12 h-12 mb-4 opacity-50" />
              <p>No products found</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
