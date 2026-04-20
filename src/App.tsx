import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Index from "./pages/Index";
import Admin from "./pages/Admin";
import Sales from "./pages/Sales";
import NotFound from "./pages/NotFound";

import { AuthProvider, useAuth } from "./contexts/authContext";
import LoginPage from "./components/LoginPage";
import Customers from "./pages/Customers";
import StoreInfo from "./pages/StoreInfo";
import Expenses from "./pages/Expenses";
import ExpensesNew from "./pages/ExpensesNew";
import ReturnSale from "./pages/ReturnSale";
import FinancialReports from "./pages/FinancialAnalytics";
import Categories from "./pages/Categories";
import Units from "./pages/Units";
import PinGate from "./components/PinGate";
import { PinProvider } from "./contexts/pinContext";
import Pin from "./pages/Pin";
import ScrollToTop from "./components/ScrollToTop";
import { Loader2 } from "lucide-react";
import { StoreProvider } from "./contexts/storeContext";

const queryClient = new QueryClient();

// Protected Route Component
const PrivateRoute = ({
  children,
  allowedRoles,
}: {
  children: JSX.Element;
  allowedRoles?: string[];
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // ✅ ROLE CHECK (missing before)
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <PinProvider>
        <AuthProvider>
        <StoreProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route
                path="/"
                element={
                  <PrivateRoute>
                    <Index />
                  </PrivateRoute>
                }
              />
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/admin"
                element={
                  <PrivateRoute allowedRoles={["superAdmin"]}>
                    <Admin />
                  </PrivateRoute>
                }
              />
              <Route
                path="/customers"
                element={
                  <PrivateRoute>
                    <Customers />
                  </PrivateRoute>
                }
              />

              <Route
                path="/pin"
                element={
                  <PinGate>
                    <Pin />
                  </PinGate>
                }
              />

              <Route
                path="/sales"
                element={
                  <PrivateRoute>
                    <PinGate>
                      <FinancialReports />
                    </PinGate>
                  </PrivateRoute>
                }
              />

              <Route
                path="/store"
                element={
                  <PrivateRoute>
                    <StoreInfo />
                  </PrivateRoute>
                }
              />
              <Route
                path="/expenses"
                element={
                  <PrivateRoute>
                    <Expenses />
                  </PrivateRoute>
                }
              />

              <Route path="/categories" element={<Categories />} />

              <Route path="/units" element={<Units />} />

              <Route
                path="/expenses/new"
                element={
                  <PrivateRoute>
                    <ExpensesNew />
                  </PrivateRoute>
                }
              />

              <Route path="/returns" element={<ReturnSale />} />

              {/* Catch-all 404 */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
          </StoreProvider>
        </AuthProvider>
      </PinProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
