import React, { useEffect, useState } from 'react';
import Sales from './Sales';
import Expenses from './Expenses';
import SalesTable from '@/components/financial/SalesTable';
import ExpensesTable from '@/components/financial/ExpenseTable';
import axios from 'axios';

const FinancialReports = () => {
    const [showSales, setShowSales] = useState(true); // optional toggle
    const [topProducts, setTopProducts] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [loadingExpenses, setLoadingExpenses] = useState(true);

  useEffect(() => {
    const fetchSales = async () => {
      const token = localStorage.getItem('token');
      const res = await axios.get('https://tahatradersbackend.vercel.app/api/transactions', {
        headers: { Authorization: `Bearer ${token}` },
      });

      const transactions = Array.isArray(res.data) ? res.data : res.data.transactions ?? res.data.data ?? [];
      // Compute topProducts (simplified)
      const map = new Map();
      transactions.forEach(t => {
        t.items.forEach(item => {
          if (!item.product) return;
          const existing = map.get(item.product._id) || { name: item.product.name, quantity: 0, revenue: 0 };
          map.set(item.product._id, {
            name: item.product.name,
            quantity: existing.quantity + item.quantity,
            revenue: existing.revenue + (item.quantity * item.product.price),
          });
        });
      });
      setTopProducts(Array.from(map.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5));
    };

    const fetchExpenses = async () => {
      setLoadingExpenses(true);
      const token = localStorage.getItem('token');
      const res = await axios.get('https://tahatradersbackend.vercel.app/api/expenses', {
        headers: { Authorization: `Bearer ${token}` },
      });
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
        <div className="min-h-screen bg-background p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">Financial Dashboard</h1>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowSales(true)}
                        className={`px-4 py-2 rounded-lg ${showSales ? 'bg-primary text-white' : 'bg-gray-200'}`}
                    >
                        Sales
                    </button>
                    <button
                        onClick={() => setShowSales(false)}
                        className={`px-4 py-2 rounded-lg ${!showSales ? 'bg-red-500 text-white' : 'bg-gray-200'}`}
                    >
                        Expenses
                    </button>
                </div>
            </div>

            {/* KPIs + Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
                <div className="space-y-6">
                    {/* Sales Section */}
                    {showSales && <Sales />}
                </div>

                <div className="space-y-6">
                    {/* Expenses Section */}
                    {!showSales && <Expenses />}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white shadow-lg rounded-xl p-4">
                    <h2 className="text-xl font-semibold mb-4">Top Products</h2>
                    <SalesTable topProducts={topProducts} />
                </div>

                <div className="bg-white shadow-lg rounded-xl p-4">
                    <h2 className="text-xl font-semibold mb-4">Expenses List</h2>
                    <ExpensesTable expenses={filteredExpenses} loading={loadingExpenses} />
                </div>
            </div>
        </div>
    );
};

export default FinancialReports;
