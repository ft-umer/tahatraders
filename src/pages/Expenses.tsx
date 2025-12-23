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

    /* -------------------- Fetch Expenses -------------------- */
    useEffect(() => {
        const fetchExpenses = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await axios.get(
                    `http://localhost:5000/api/expenses`,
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

            if (filter === 'day') {
                return d.toDateString() === now.toDateString();
            }

            if (filter === 'week') {
                const start = new Date(now);
                start.setDate(now.getDate() - now.getDay());
                start.setHours(0, 0, 0, 0);
                return d >= start;
            }

            if (filter === 'month') {
                return (
                    d.getMonth() === now.getMonth() &&
                    d.getFullYear() === now.getFullYear()
                );
            }

            return true;
        });
    }, [expenses, filter]);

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


    /* -------------------- Render -------------------- */
    return (
        <div className="min-h-screen bg-background p-6">
            <div className="mx-auto max-w-6xl space-y-6">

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

                    <Link to="/expenses/new">
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Expense
                        </Button>
                    </Link>
                </div>

                {/* Filters */}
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
        </div>
    );
};

export default Expenses;
