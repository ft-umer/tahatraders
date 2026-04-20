import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  ArrowLeft,
  Download,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Wallet as WalletIcon,
} from "lucide-react";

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
} from "recharts";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ExpensesNew from "./ExpensesNew";
import { CategorySidebar } from "@/components/pos/CategorySidebar";
import { categories } from "@/data/products";

/* -------------------- Types -------------------- */
type Expense = {
  _id: string;
  title: string;
  category: string;
  amount: number;
  createdAt: string;
};

type ExpensesProps = {
  hideSidebar?: boolean; // new optional prop
};

type FilterType = "day" | "week" | "month";

/* -------------------- Component -------------------- */
const Expenses = ({ hideSidebar }: ExpensesProps) => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filter, setFilter] = useState<FilterType>("day");
  const [loading, setLoading] = useState(true);
  const [openAdd, setOpenAdd] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<any | null>(null);
  const [openEdit, setOpenEdit] = useState(false);
  const [deleteExpense, setDeleteExpense] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10; // adjust as needed

  const [customRange, setCustomRange] = useState<{
    from: Date | null;
    to: Date | null;
  }>({
    from: null,
    to: null,
  });

  const refreshExpenses = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await axios.get(
        "https://tahatradersbackend.vercel.app/api/expenses",
        { headers: { Authorization: `Bearer ${token}` } },
      );

      const list = Array.isArray(res.data)
        ? res.data
        : (res.data.expenses ?? res.data.data ?? []);

      setExpenses(list);
    } catch {
      toast.error("Failed to refresh expenses");
    } finally {
      setLoading(false);
    }
  };

  /* -------------------- Fetch Expenses -------------------- */
  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(
          `https://tahatradersbackend.vercel.app/api/expenses`,
          { headers: { Authorization: `Bearer ${token}` } },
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
        toast.error("Failed to load expenses");
      } finally {
        setLoading(false);
      }
    };
    fetchExpenses();
  }, []);

  const deleteExpenses = async (id: string) => {
    try {
      setDeleteExpense(id);
      const token = localStorage.getItem("token");
      await axios.delete(
        `https://tahatradersbackend.vercel.app/api/expenses/${id}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );

      toast.success("Expense deleted");
      await refreshExpenses();
    } catch {
      toast.error("Failed to delete expense");
    } finally {
      setDeleteExpense(null);
    }
  };

  /* -------------------- Date Filtering -------------------- */

  const filteredExpenses = useMemo(() => {
    const now = new Date();
    return expenses.filter((e) => {
      const d = new Date(e.createdAt);

      // If custom range is set
      if (customRange.from && customRange.to) {
        const start = new Date(customRange.from);
        start.setHours(0, 0, 0, 0);
        const end = new Date(customRange.to);
        end.setHours(23, 59, 59, 999);
        return d >= start && d <= end;
      }

      // Default day/week/month filtering (YEAR SAFE)
      if (filter === "day") {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);

        const end = new Date(now);
        end.setHours(23, 59, 59, 999);

        return d >= start && d <= end;
      }

      if (filter === "week") {
        const start = new Date(now);
        start.setDate(now.getDate() - 6); // last 7 days
        start.setHours(0, 0, 0, 0);

        const end = new Date(now);
        end.setHours(23, 59, 59, 999);

        return d >= start && d <= end;
      }

      if (filter === "month") {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
          23,
          59,
          59,
          999,
        );

        return d >= start && d <= end;
      }

      return true;
    });
  }, [expenses, filter, customRange]);

  /* -------------------- KPIs -------------------- */
  const totalExpense = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses],
  );

  const avgExpense = useMemo(
    () => totalExpense / (filteredExpenses.length || 1),
    [totalExpense, filteredExpenses.length],
  );

  /* -------------------- Charts -------------------- */

  // Category Pie
  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    filteredExpenses.forEach((e) => {
      map.set(e.category, (map.get(e.category) || 0) + e.amount);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredExpenses]);

  const topCategories = categoryData.slice().sort((a, b) => b.value - a.value); // descending by value

  const maxSlices = 7;
  const pieData =
    topCategories.length > maxSlices
      ? [
          ...topCategories.slice(0, maxSlices - 1),
          {
            name: "Others",
            value: topCategories
              .slice(maxSlices - 1)
              .reduce((sum, c) => sum + c.value, 0),
          },
        ]
      : topCategories;

  const dailyData = useMemo(() => {
    const map = new Map<string, number>();

    filteredExpenses.forEach((e) => {
      const date = new Date(e.createdAt);
      const day = date.getDate();
      const month = date.toLocaleString("default", { month: "short" });
      const key = `${day}-${month}-${date.getFullYear()}`; // include year for proper ordering

      map.set(key, (map.get(key) || 0) + e.amount);
    });

    // Convert Map to array and sort by date
    return Array.from(map.entries())
      .map(([key, amount]) => {
        const [day, month, year] = key.split("-");
        const date = new Date(`${month} ${day}, ${year}`);
        return { day: `${day}-${month}`, amount, dateObj: date };
      })
      .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime()) // sort ascending
      .map(({ day, amount }) => ({ day, amount })); // remove dateObj before returning
  }, [filteredExpenses]);

  // Monthly Comparison
  const monthlyData = useMemo(() => {
    const map = new Map<string, number>();

    filteredExpenses.forEach((e) => {
      const d = new Date(e.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      map.set(key, (map.get(key) || 0) + e.amount);
    });

    return Array.from(map.entries()).map(([key, amount]) => {
      const [year, month] = key.split("-");
      return {
        month: `${new Date(Number(year), Number(month) - 1).toLocaleString(
          "default",
          {
            month: "short",
          },
        )} ${year}`,
        amount,
      };
    });
  }, [filteredExpenses]);

  const hourlyData = useMemo(() => {
    if (filter !== "day") return [];

    const hoursMap = new Map<number, number>();
    filteredExpenses.forEach((e) => {
      const hour = new Date(e.createdAt).getHours();
      hoursMap.set(hour, (hoursMap.get(hour) || 0) + e.amount);
    });

    const data: { hour: string; amount: number }[] = [];
    for (let i = 0; i < 24; i++) {
      data.push({
        hour: `${i}:00`,
        amount: hoursMap.get(i) || 0,
      });
    }
    return data;
  }, [filteredExpenses, filter]);

  const exportExpensesCSV = () => {
    if (!filteredExpenses.length) {
      toast.error("No expenses to export");
      return;
    }

    const headers = ["Date", "Title", "Category", "Amount"];

    const rows = filteredExpenses.map((e) => [
      new Date(e.createdAt).toLocaleDateString(),
      e.title,
      e.category,
      e.amount.toString(),
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `expenses-${filter}-${
      new Date().toISOString().split("T")[0]
    }.csv`;
    link.click();

    URL.revokeObjectURL(url);
    toast.success("Expenses CSV exported");
  };

 const searchedExpenses = useMemo(() => {
    return filteredExpenses.filter((e) => {
      const q = searchQuery.toLowerCase();
      return (
        e.title.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
      );
    });
  }, [filteredExpenses, searchQuery]);


   const paginatedExpenses = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return searchedExpenses.slice(start, start + itemsPerPage);
  }, [searchedExpenses, currentPage]);

  const totalPages = Math.ceil(searchedExpenses.length / itemsPerPage);


  const exportExpensesPDF = () => {
    if (!filteredExpenses.length) {
      toast.error("No expenses to export");
      return;
    }

    const win = window.open("", "_blank");
    if (!win) {
      toast.error("Allow popups to export PDF");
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
          <strong>Rs ${totalExpense.toFixed(2)}</strong>
        </div>
        <div class="box">
          <div>Transactions</div>
          <strong>${filteredExpenses.length}</strong>
        </div>
        <div class="box">
          <div>Average Expense</div>
          <strong>Rs ${avgExpense.toFixed(2)}</strong>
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
          ${filteredExpenses
            .map(
              (e) => `
            <tr>
              <td>${new Date(e.createdAt).toLocaleDateString()}</td>
              <td>${e.title}</td>
              <td>${e.category}</td>
              <td>Rs ${e.amount}</td>
            </tr>
          `,
            )
            .join("")}
        </tbody>
      </table>
    </body>
  </html>
  `;

    win.document.write(html);
    win.document.close();
    win.onload = () => win.print();

    toast.success("Expense PDF ready");
  };

  /* -------------------- Render -------------------- */
  return (
    <div
      className={`min-h-screen bg-background ${
        !hideSidebar ? "admin-grid" : ""
      }`}
    >
      {/* Only render sidebar if hideSidebar is NOT true */}
      {!hideSidebar && <CategorySidebar />}

      <div className="max-w-7xl space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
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

        <h2 className="text-lg font-semibold text-muted-foreground">
          Overview
        </h2>
        {/* Filters */}
        <div className="flex justify-between items-center gap-2">
          {/* Left: Day/Week/Month Buttons */}
          <div className="flex gap-2 bg-secondary p-1 rounded-lg shadow-sm">
            {(["day", "week", "month"] as FilterType[]).map((f) => (
              <Button
                key={f}
                variant={filter === f ? "default" : "outline"}
                onClick={() => setFilter(f)}
                className={`capitalize px-4 py-2 text-sm font-medium transition-colors ${
                  filter === f
                    ? "bg-primary text-white hover:bg-primary/90"
                    : "hover:bg-primary hover:text-white"
                }`}
              >
                {f}
              </Button>
            ))}
          </div>

          {/* Right: Custom Date Range */}
          <div className="flex gap-2 items-center bg-secondary/100 p-2 rounded-lg shadow-sm">
            <input
              type="date"
              value={
                customRange.from
                  ? customRange.from.toISOString().slice(0, 10)
                  : ""
              }
              onChange={(e) =>
                setCustomRange({
                  ...customRange,
                  from: e.target.value ? new Date(e.target.value) : null,
                })
              }
              className="border rounded px-3 py-1 bg-secondary-foreground/10"
            />
            <span className="font-semibold">to</span>
            <input
              type="date"
              value={
                customRange.to ? customRange.to.toISOString().slice(0, 10) : ""
              }
              onChange={(e) =>
                setCustomRange({
                  ...customRange,
                  to: e.target.value ? new Date(e.target.value) : null,
                })
              }
              className="border rounded px-3 py-1 bg-secondary-foreground/10"
            />
            <Button
              onClick={() => {
                setCustomRange({ from: null, to: null });
                setFilter("day"); // reset filter
                toast.success("Custom range cleared");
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
              Rs {totalExpense.toFixed(2)}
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
              Rs {avgExpense.toFixed(2)}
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
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={90}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={`hsl(${i * 60}, 70%, 50%)`} />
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
                {filter === "day"
                  ? "Hourly Expenses"
                  : filter === "week"
                    ? "Weekly Expenses"
                    : "Monthly Expenses"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={
                    filter === "day"
                      ? hourlyData
                      : filter === "week"
                        ? dailyData
                        : monthlyData
                  }
                >
                  <XAxis
                    dataKey={
                      filter === "day"
                        ? "hour"
                        : filter === "week"
                          ? "day"
                          : "month"
                    }
                  />
                  <YAxis />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(220,18%,13%)",
                      border: "1px solid hsl(220,14%,22%)",
                      borderRadius: "8px",
                      color: "white",
                    }}
                  />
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
            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2 mb-4">
              <input
                type="text"
                placeholder="Search by title or category..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1); // reset to first page on search
                }}
                className="border rounded px-3 py-2 w-full md:w-1/3 focus:outline-none focus:ring focus:ring-primary"
              />

              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages || 1}
                </span>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={currentPage === totalPages || totalPages === 0}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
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
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedExpenses.map((e) => (
                    <TableRow key={e._id}>
                      <TableCell>
                        {new Date(e.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{e.title}</TableCell>
                      <TableCell>{e.category}</TableCell>
                      <TableCell className="text-right font-medium text-red-500">
                        Rs {e.amount}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedExpense(e);
                            setOpenEdit(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="ml-1"
                          onClick={() => deleteExpenses(e._id)}
                        >
                          {deleteExpense ? (
                            <Loader2 className="h-4 w-4" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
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
      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
          </DialogHeader>

          <ExpensesNew
            onClose={() => setOpenAdd(false)}
            onSuccess={async () => {
              setOpenAdd(false);
              await refreshExpenses();
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Expense</DialogTitle>
          </DialogHeader>

          <ExpensesNew
            expense={selectedExpense} // ✅ full object
            onClose={() => {
              setOpenEdit(false);
              setSelectedExpense(null);
            }}
            onSuccess={async () => {
              setOpenEdit(false);
              setSelectedExpense(null);
              await refreshExpenses();
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Expenses;
