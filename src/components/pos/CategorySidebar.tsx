import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  LayoutGrid,
  Store as StoreIcon,
  Users,
  Home,
  Settings,
  CreditCard,
  ShoppingCart,
  Archive,
  GitGraph,
  PieChart,
  BarChart,
  Clipboard,
  ClipboardList,
  Lock,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggles";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import Sales from "@/pages/Sales";
import { useAuth } from "@/contexts/authContext";
import ReturnSale from "@/pages/ReturnSale";

interface CategorySidebarProps {
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
  handleBarcodeScan: (barcode: string) => void;
}

const iconMap: Record<string, React.ReactNode> = {
  Dashboard: <Home className="w-5 h-5" />,
  Customers: <Users className="w-5 h-5" />,
  TrialBalance: <CreditCard className="w-5 h-5" />,
  Sales: <BarChart className="w-5 h-5" />,
  SalesList: <ClipboardList className="w-5 h-5" />,
  Products: <LayoutGrid className="w-5 h-5" />,
  Inventory: <Archive className="w-5 h-5" />,
  Expenses: <PieChart className="w-5 h-5" />, // ✅ NEW
  ReturnSale: <ShoppingCart className="w-5 h-5" />,
  Units: <GitGraph className="w-5 h-5" />,
  Categories: <LayoutGrid className="w-5 h-5" />,
  Pin: <Lock className="w-5 h-5" />
};

export function CategorySidebar({ onSelectCategory }: CategorySidebarProps) {
  const [storeName, setStoreName] = useState("");
  const [storeSubName, setStoreSubName] = useState("");
  const [storeLogo, setStoreLogo] = useState<string | null>(null);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const selectedCategory = (() => {
    if (location.pathname === "/") return "dashboard";
    if (location.pathname === "/returns") return "return";
    if (location.pathname === "/sales") return "salesPage";
    if (location.pathname === "/units") return "units";
    if (location.pathname === "/categories") return "categories";

    if (location.pathname.includes("customers")) return "customers";
    if (location.pathname.includes("trialBalance")) return "trialBalance";
    if (location.pathname.includes("products")) return "products";
    if (location.pathname.includes("inventory")) return "inventory";
    if (location.pathname.includes("expenses")) return "expenses";
    if (location.pathname.includes("pin")) return "Pin";
    return "";
  })();

  useEffect(() => {
    const fetchStoreInfo = async () => {
      try {
        const res = await axios.get(
          "https://tahatradersbackend.vercel.app/api/store",
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        if (res.data) {
          setStoreName(res.data.name || "");
          setStoreSubName(res.data.subName || "");
          setStoreLogo(res.data.logo || null);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchStoreInfo();
  }, []);
  

  return (
    <aside className="bg-sidebar max-h-screen h-full flex flex-col border-r">
      {/* Logo */}
      <div className="p-4 border-b">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 flex items-center justify-center overflow-hidden">
            <Link to={"/"}>
            {storeLogo ? (
              <img
                src={storeLogo}
                alt="Store Logo"
                className="w-full h-full object-contain"
              />
            ) : (
              <StoreIcon className="w-6 h-6 text-primary-foreground" />
            )}
            </Link>
          </div>
          <div>
           <Link to={"/"}>
            <h1 className="font-semibold text-sidebar-foreground">
              {storeName}
            </h1>
            <p className="text-xs text-muted-foreground">{storeSubName}</p>
           </Link>
          </div>
        </div>
      </div>

      {/* Scanner, Theme Toggle, Admin Button */}
      <div className="flex items-center justify-end p-3 border-b gap-2">
        <ThemeToggle />
        <Link to="/store">
          <Button variant="outline" size="icon" title="Admin Panel">
            <Settings className="w-4 h-4" />
          </Button>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-3 mb-3">
          Navigation
        </p>

        {/* Dashboard */}
        <Link to="/">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "dashboard"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("dashboard")}
          >
            {iconMap["Dashboard"]}
            <span className="ml-2">Add Sale</span>
          </Button>
        </Link>

        <Link to="/returns">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "return"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("return")}
          >
            {iconMap["ReturnSale"]}
            <span className="ml-2">Return Sale</span>
          </Button>
        </Link>

        {/* Another Sales Link */}
        <Link to="/sales">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "salesPage"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("salesPage")}
          >
            {iconMap["Sales"]}
            <span className="ml-2">Sales Analytics</span>
          </Button>
        </Link>

          <Link to="/expenses">
            <Button
              variant="category"
              className={`w-full ${
                selectedCategory === "expenses"
                  ? "bg-primary text-primary-foreground"
                  : ""
              }`}
              onClick={() => onSelectCategory("expenses")}
            >
              {iconMap["Expenses"]}
              <span className="ml-2">Expenses</span>
            </Button>
          </Link>

        <Link to="/units">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "units"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("units")}
          >
            {iconMap["Units"]}
            <span className="ml-2">Units</span>
          </Button>
        </Link>

         <Link to="/categories">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "categories"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("categories")}
          >
            {iconMap["Categories"]}
            <span className="ml-2">Categories</span>
          </Button>
        </Link>
        
        

        <Link to="/?tab=customers">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "customers"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("customers")}
          >
            {iconMap["Customers"]}
            <span className="ml-2">Customers</span>
          </Button>
        </Link>

        {/* Admin Tabs */}
        <Link to="/admin?tab=trialBalance">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "trialBalance"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("trialBalance")}
          >
            {iconMap["TrialBalance"]}
            <span className="ml-2">Trial Balance</span>
          </Button>
        </Link>

        {/* Sales */}
        <Link to="/admin?tab=sales">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "sales"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("sales")}
          >
            {iconMap["SalesList"]}
            <span className="ml-2">Sales List</span>
          </Button>
        </Link>

        <Link to="/admin?tab=products">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "products"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("products")}
          >
            {iconMap["Products"]}
            <span className="ml-2">Products</span>
          </Button>
        </Link>

        <Link to="/admin?tab=inventory">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "inventory"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("inventory")}
          >
            {iconMap["Inventory"]}
            <span className="ml-2">Inventory</span>
          </Button>
        </Link>
        
          <Link to="/pin">
          <Button
            variant="category"
            className={`w-full ${
              selectedCategory === "pin"
                ? "bg-primary text-primary-foreground"
                : ""
            }`}
            onClick={() => onSelectCategory("pin")}
          >
            {iconMap["Pin"]}
            <span className="ml-2">Pin</span>
          </Button>
        </Link>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t flex flex-col items-center gap-2">
        <Button
          variant="destructive"
          size="sm"
          className="w-full"
          onClick={() => {
            logout();
            navigate("/login"); // redirect inside router context
          }} // <-- call logout from context
        >
          Logout
        </Button>
        <p className="text-xs text-muted-foreground text-center">
          v1.0 • {new Date().toLocaleDateString()}
        </p>
      </div>
    </aside>
  );
}
