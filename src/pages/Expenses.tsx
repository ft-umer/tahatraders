import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import {
    ArrowLeft,
    Download,
    FileText,
    Plus,
    Wallet as WalletIcon,
} from 'lucide-react';

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    Legend,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import ExpensesNew from './ExpensesNew';

/* -------------------- Types -------------------- */
type Expense = {
    _id: string;
    title: string;
    category: string;
    amount: number;
    createdAt: string;
};

type FilterType = 'day' | 'week' | 'month';

/* -------------------- Component -------------------- */
const Expenses = () => {
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [filter, setFilter] = useState<FilterType>('day');
    const [loading, setLoading] = useState(true);
    const [openAdd, setOpenAdd] = useState(false);
    const [customRange, setCustomRange] = useState<{ from: Date | null; to: Date | null }>({
        from: null,
        to: null,
    });



    /* -------------------- Fetch Expenses -------------------- */
    useEffect(() => {
        const fetchExpenses = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await axios.get(
                    `https://tahatradersbackend.vercel.app/api/expenses`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                const list = Array.isArray(res.data)
                    ? res.data
                    : Array.isArray(res.data.expenses)
                        ? res.data.expenses
                        : Array.isArray(res.data.data)
                            ? res.data.data
                            : [];

                setExpenses(list);

            } catch {
                toast.error('Failed to load expenses');
            } finally {
                setLoading(false);
            }
        };
        fetchExpenses();
    }, []);

    /* -------------------- Date Filtering -------------------- */
    const now = new Date();

    const filteredExpenses = useMemo(() => {
        return expenses.filter(e => {
            const d = new Date(e.createdAt);

            // If custom range is set
            if (customRange.from && customRange.to) {
                const start = new Date(customRange.from);
                start.setHours(0, 0, 0, 0);
                const end = new Date(customRange.to);
                end.setHours(23, 59, 59, 999);
                return d >= start && d <= end;
            }

            // Default day/week/month filtering
            if (filter === 'day') return d.toDateString() === now.toDateString();
            if (filter === 'week') {
                const start = new Date(now);
                start.setDate(now.getDate() - now.getDay());
                start.setHours(0, 0, 0, 0);
                return d >= start;
            }
            if (filter === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();

            return true;
        });
    }, [expenses, filter, customRange]);

    /* -------------------- KPIs -------------------- */
    const totalExpense = useMemo(
        () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
        [filteredExpenses]
    );

    const avgExpense = useMemo(
        () => totalExpense / (filteredExpenses.length || 1),
        [totalExpense, filteredExpenses.length]
    );

    /* -------------------- Charts -------------------- */

    // Category Pie
    const categoryData = useMemo(() => {
        const map = new Map<string, number>();
        filteredExpenses.forEach(e => {
            map.set(e.category, (map.get(e.category) || 0) + e.amount);
        });
        return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
    }, [filteredExpenses]);

    const dailyData = useMemo(() => {
        const map = new Map<number, number>();

        filteredExpenses.forEach(e => {
            const day = new Date(e.createdAt).getDate();
            map.set(day, (map.get(day) || 0) + e.amount);
        });

        return Array.from(map.entries()).map(([day, amount]) => ({
            day: `Day ${day}`,
            amount,
        }));
    }, [filteredExpenses]);


    // Monthly Comparison
    const monthlyData = useMemo(() => {
        const map = new Map<string, number>();

        expenses.forEach(e => {
            const d = new Date(e.createdAt);
            const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
            map.set(key, (map.get(key) || 0) + e.amount);
        });

        return Array.from(map.entries()).map(([key, amount]) => {
            const [year, month] = key.split('-');
            return {
                month: `${new Date(Number(year), Number(month) - 1).toLocaleString('default', {
                    month: 'short',
                })} ${year}`,
                amount,
            };
        });
    }, [expenses]);

    const exportExpensesCSV = () => {
        if (!filteredExpenses.length) {
            toast.error('No expenses to export');
            return;
        }

        const headers = ['Date', 'Title', 'Category', 'Amount'];

        const rows = filteredExpenses.map(e => [
            new Date(e.createdAt).toLocaleDateString(),
            e.title,
            e.category,
            e.amount.toString(),
        ]);

        const csv = [headers, ...rows]
            .map(row => row.join(','))
            .join('\n');

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `expenses-${filter}-${new Date().toISOString().split('T')[0]}.csv`;
        link.click();

        URL.revokeObjectURL(url);
        toast.success('Expenses CSV exported');
    };

    const exportExpensesPDF = () => {
        if (!filteredExpenses.length) {
            toast.error('No expenses to export');
            return;
        }

        const win = window.open('', '_blank');
        if (!win) {
            toast.error('Allow popups to export PDF');
            return;
        }

        const html = `
  <html>
    <head>
      <title>Expense Report</title>
      <style>
        body { font-family: Arial; padding: 20px; }
        h1 { margin-bottom: 16px; }
        .kpis { display: grid; grid-template-columns: repeat(3,1fr); gap: 16px; margin-bottom: 24px; }
        .box { background:#f5f5f5; padding:16px; border-radius:8px; }
        table { width:100%; border-collapse: collapse; }
        th, td { border:1px solid #ddd; padding:8px; }
        th { background:#f0f0f0; }
      </style>
    </head>
    <body>
      <h1>Expense Report (${filter})</h1>

      <div class="kpis">
        <div class="box">
          <div>Total Expenses</div>
          <strong>Rs ${totalExpense.toFixed(0)}</strong>
        </div>
        <div class="box">
          <div>Transactions</div>
          <strong>${filteredExpenses.length}</strong>
        </div>
        <div class="box">
          <div>Average Expense</div>
          <strong>Rs ${avgExpense.toFixed(0)}</strong>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Title</th>
            <th>Category</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          ${filteredExpenses.map(e => `
            <tr>
              <td>${new Date(e.createdAt).toLocaleDateString()}</td>
              <td>${e.title}</td>
              <td>${e.category}</td>
              <td>Rs ${e.amount}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </body>
  </html>
  `;

        win.document.write(html);
        win.document.close();
        win.onload = () => win.print();

        toast.success('Expense PDF ready');
    };




    /* -------------------- Render -------------------- */
    return (
        <div className="min-h-screen bg-background p-6">
            <div className="mx-auto max-w-7xl space-y-6">

                {/* Header */}
                <div className="flex items-center justify-between">


                    <div className="flex items-center gap-3">
                        <Link to="/admin">
                            <Button variant="outline" size="icon">
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                        </Link>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Expense Analytics
                        </h1>
                    </div>

                    <div className="flex gap-2">
                        <Button variant="outline" onClick={exportExpensesCSV}>
                            <Download className="h-4 w-4 mr-2" />
                            CSV
                        </Button>

                        <Button variant="outline" onClick={exportExpensesPDF}>
                            <FileText className="h-4 w-4 mr-2" />
                            PDF
                        </Button>

                        <Button onClick={() => setOpenAdd(true)}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Expense
                        </Button>
                    </div>


                </div>

                <h2 className="text-lg font-semibold text-muted-foreground">Overview</h2>
                {/* Filters */}
                <div className="flex justify-between items-center gap-2">
                    {/* Left: Day/Week/Month Buttons */}
                    <div className="flex gap-2">
                        {(['day', 'week', 'month'] as FilterType[]).map(f => (
                            <Button
                                key={f}
                                variant={filter === f ? 'default' : 'outline'}
                                onClick={() => setFilter(f)}
                                className="capitalize"
                            >
                                {f}
                            </Button>
                        ))}
                    </div>

                    {/* Right: Custom Date Range */}
                    <div className="flex gap-2 items-center bg-gray-100 p-2 rounded-lg shadow-sm">
                        <input
                            type="date"
                            value={customRange.from ? customRange.from.toISOString().slice(0, 10) : ''}
                            onChange={(e) =>
                                setCustomRange({ ...customRange, from: e.target.value ? new Date(e.target.value) : null })
                            }
                            className="border rounded px-3 py-1"
                        />
                        <span className="font-semibold">to</span>
                        <input
                            type="date"
                            value={customRange.to ? customRange.to.toISOString().slice(0, 10) : ''}
                            onChange={(e) =>
                                setCustomRange({ ...customRange, to: e.target.value ? new Date(e.target.value) : null })
                            }
                            className="border rounded px-3 py-1"
                        />
                        <Button
                            onClick={() => {
                                setCustomRange({ from: null, to: null });
                                setFilter('day'); // reset filter
                                toast.success('Custom range cleared');
                            }}
                            className="px-4 py-1 bg-primary"
                        >
                            Reset
                        </Button>
                    </div>
                </div>


                {/* KPIs */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle>Total Expenses</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-bold text-red-500">
                            Rs {totalExpense.toFixed(0)}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Transactions</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-bold">
                            {filteredExpenses.length}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Average Expense</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-bold">
                            Rs {avgExpense.toFixed(0)}
                        </CardContent>
                    </Card>
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Expenses by Category</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ResponsiveContainer width="100%" height={260}>
                                <PieChart>
                                    <Pie
                                        data={categoryData}
                                        dataKey="value"
                                        nameKey="name"
                                        outerRadius={90}
                                    >
                                        {categoryData.map((_, i) => (
                                            <Cell
                                                key={i}
                                                fill={`hsl(${i * 60}, 70%, 50%)`}
                                            />
                                        ))}
                                    </Pie>
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {filter === 'month'
                                    ? 'Daily Expenses (Selected Month)'
                                    : 'Monthly Expense Comparison'}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ResponsiveContainer width="100%" height={260}>
                                <BarChart data={filter === 'month' ? dailyData : monthlyData}>
                                    <XAxis dataKey={filter === 'month' ? 'day' : 'month'} />
                                    <YAxis />
                                    <Tooltip />
                                    <Bar dataKey="amount" fill="hsl(0, 72%, 51%)" />
                                </BarChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>

                </div>

                {/* Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Expense List</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <p className="py-6 text-center text-muted-foreground">
                                Loading expenses...
                            </p>
                        ) : filteredExpenses.length ? (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Title</TableHead>
                                        <TableHead>Category</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredExpenses.map(e => (
                                        <TableRow key={e._id}>
                                            <TableCell>
                                                {new Date(e.createdAt).toLocaleDateString()}
                                            </TableCell>
                                            <TableCell>{e.title}</TableCell>
                                            <TableCell>{e.category}</TableCell>
                                            <TableCell className="text-right font-medium text-red-500">
                                                Rs {e.amount}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                            <p className="py-6 text-center text-muted-foreground">
                                No expenses found for selected period
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
            {/* Add Expense Modal */}
            <Dialog open={openAdd} onOpenChange={setOpenAdd}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add Expense</DialogTitle>
                    </DialogHeader>

                    <ExpensesNew
                        onClose={() => setOpenAdd(false)}
                        onSuccess={async () => {
                            setOpenAdd(false);
                            setLoading(true);

                            try {
                                const token = localStorage.getItem('token');
                                const res = await axios.get(
                                    'https://tahatradersbackend.vercel.app/api/expenses',
                                    { headers: { Authorization: `Bearer ${token}` } }
                                );

                                const list = Array.isArray(res.data)
                                    ? res.data
                                    : res.data.expenses ?? res.data.data ?? [];

                                setExpenses(list);
                                toast.success('Expenses refreshed');
                            } catch {
                                toast.error('Failed to refresh expenses');
                            } finally {
                                setLoading(false);
                            }
                        }}
                    />
                </DialogContent>
            </Dialog>

        </div>

    );
};

export default Expenses;
