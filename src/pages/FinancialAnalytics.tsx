import React, { useEffect, useState } from "react";
import Sales from "./Sales";
import Expenses from "./Expenses";
import SalesTable from "@/components/financial/SalesTable";
import ExpensesTable from "@/components/financial/ExpenseTable";
import axios from "axios";
import { CategorySidebar } from "@/components/pos/CategorySidebar";

const FinancialReports = () => {
  const [showSales, setShowSales] = useState(true);
  const [topProducts, setTopProducts] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [loadingExpenses, setLoadingExpenses] = useState(true);

  useEffect(() => {
    const fetchSales = async () => {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        "https://tahatradersbackend.vercel.app/api/transactions",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const transactions = Array.isArray(res.data)
        ? res.data
        : res.data.transactions ?? res.data.data ?? [];

      const map = new Map();
      transactions.forEach((t) => {
        t.items.forEach((item) => {
          if (!item.product) return;
          const existing = map.get(item.product._id) || {
            name: item.product.name,
            quantity: 0,
            revenue: 0,
          };
          map.set(item.product._id, {
            name: item.product.name,
            quantity: existing.quantity + item.quantity,
            revenue: existing.revenue + item.quantity * item.product.price,
          });
        });
      });

      setTopProducts(
        Array.from(map.values())
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, 5)
      );
    };

    const fetchExpenses = async () => {
      setLoadingExpenses(true);
      const token = localStorage.getItem("token");
      const res = await axios.get(
        "https://tahatradersbackend.vercel.app/api/expenses",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const list = Array.isArray(res.data)
        ? res.data
        : res.data.expenses ?? res.data.data ?? [];
      setFilteredExpenses(list);
      setLoadingExpenses(false);
    };

    fetchSales();
    fetchExpenses();
  }, []);

  return (
    <div className="min-h-screen admin-grid bg-background">
      {/* Category Sidebar */}
      <CategorySidebar />

      <div className="max-w-7xl space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">
            Financial Dashboard
          </h1>
          <div className="flex gap-2">
            <button
              onClick={() => setShowSales(true)}
              className={`px-4 py-2 rounded-lg ${
                showSales ? "bg-primary text-white" : "bg-secondary/100"
              }`}
            >
              Sales
            </button>
            <button
              onClick={() => setShowSales(false)}
              className={`px-4 py-2 rounded-lg ${
                !showSales ? "bg-red-500 text-white" : "bg-secondary/100"
              }`}
            >
              Expenses
            </button>
          </div>
        </div>

        {/* Dashboard content */}
        <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
          {showSales ? (
            <Sales topProducts={topProducts} />
          ) : (
            <Expenses
              expenses={filteredExpenses}
              loading={loadingExpenses}
              hideSidebar={true} // Pass this prop
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default FinancialReports;
