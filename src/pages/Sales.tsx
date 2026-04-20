import { useMemo, useCallback, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { Transaction } from "@/types/pos";
import { Button } from "@/components/ui/button";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { addDays, startOfWeek, startOfMonth } from "date-fns";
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
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Users,
  Download,
  FileText,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { toast } from "sonner";
import axios from "axios";

const COLORS = [
  "hsl(174, 72%, 46%)",
  "hsl(142, 72%, 46%)",
  "hsl(38, 92%, 50%)",
  "hsl(0, 72%, 51%)",
  "hsl(220, 70%, 50%)",
];
type DateRange = {
  start: Date;
  end: Date;
  label: string;
};

const Sales = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filter, setFilter] = useState<"day" | "week" | "month">("day");
  const [periodOffset, setPeriodOffset] = useState<{
    day: number;
    week: number;
    month: number;
  }>({
    day: 0,
    week: 0,
    month: 0,
  });
  const [customRange, setCustomRange] = useState<{
    from: Date | null;
    to: Date | null;
  }>({
    from: null,
    to: null,
  });

  const startOfDayUTC = (d: Date) =>
    new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0),
    );
  const endOfDayUTC = (d: Date) =>
    new Date(
      Date.UTC(
        d.getUTCFullYear(),
        d.getUTCMonth(),
        d.getUTCDate(),
        23,
        59,
        59,
        999,
      ),
    );

  const startOfWeekUTC = (d: Date) => {
    const day = d.getUTCDay(); // 0 = Sunday
    const diff = day; // start of week = Sunday
    const start = new Date(d);
    start.setUTCDate(d.getUTCDate() - diff);
    return startOfDayUTC(start);
  };

  const endOfWeekUTC = (d: Date) => {
    const start = startOfWeekUTC(d);
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 6);
    return endOfDayUTC(end);
  };

  const startOfMonthUTC = (d: Date) =>
    new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 0, 0, 0, 0));
  const endOfMonthUTC = (d: Date) =>
    new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 23, 59, 59, 999),
    );

  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(
          "https://tahatradersbackend.vercel.app/api/transactions",
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );

        // Defensive check: ensure we always have an array
        let transactionsArray: Transaction[] = [];
        if (Array.isArray(res.data)) {
          transactionsArray = res.data;
        } else if (Array.isArray(res.data.transactions)) {
          transactionsArray = res.data.transactions;
        } else if (Array.isArray(res.data.data)) {
          transactionsArray = res.data.data;
        }

        setTransactions(transactionsArray);
      } catch (err) {
        console.error("Fetch Transactions Error:", err);
        toast.error("Failed to fetch transactions");
        setTransactions([]); // fallback
      }
    };

    fetchTransactions();
  }, []);

  const calculateTotal = (t: Transaction) =>
    t.items.reduce(
      (sum, i) => sum + (i.product?.price ?? 0) * (i.quantity ?? 0),
      0,
    );

  const [showStats, setShowStats] = useLocalStorage<boolean>(
    "pos-show-stats",
    false,
  );

  const toLocal = (date: string | Date) => new Date(date);

  const getDateRange = (
    filter: "day" | "week" | "month",
    periodOffset: number = 0,
  ): DateRange => {
    const now = new Date();

    let start: Date, end: Date, label: string;

    if (filter === "day") {
      const target = new Date(
        now.getTime() + periodOffset * 24 * 60 * 60 * 1000,
      );
      start = startOfDayUTC(target);
      end = endOfDayUTC(target);
      label =
        periodOffset === 0
          ? "Today"
          : periodOffset === -1
            ? "Yesterday"
            : `${Math.abs(periodOffset)} days ago`;
    } else if (filter === "week") {
      const target = new Date(
        now.getTime() + periodOffset * 7 * 24 * 60 * 60 * 1000,
      );
      start = startOfWeekUTC(target);
      end = endOfWeekUTC(target);
      label =
        periodOffset === 0
          ? "This Week"
          : periodOffset === -1
            ? "Last Week"
            : `${Math.abs(periodOffset)} weeks ago`;
    } else {
      // month
      const target = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + periodOffset, 1),
      );

      start = startOfMonthUTC(target);
      end = endOfMonthUTC(target);
      label =
        periodOffset === 0
          ? "This Month"
          : periodOffset === -1
            ? "Last Month"
            : `${Math.abs(periodOffset)} months ago`;
    }

    return { start, end, label };
  };

  const dateRange = useMemo(() => {
    if (customRange.from && customRange.to) {
      return {
        start: startOfDayUTC(customRange.from), // start of 'from' day in UTC
        end: endOfDayUTC(customRange.to), // end of 'to' day in UTC
        label: `${customRange.from.toLocaleDateString()} - ${customRange.to.toLocaleDateString()}`,
      };
    }
    return getDateRange(filter, periodOffset[filter]);
  }, [filter, periodOffset, customRange]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const created = new Date(t.createdAt); // UTC timestamp from DB
      return created >= dateRange.start && created <= dateRange.end;
    });
  }, [transactions, dateRange]);

  const dailySales = useMemo(() => {
    const data: { date: string; sales: number }[] = [];

    if (filter === "day") {
      // hourly sales
      for (let hour = 0; hour < 24; hour++) {
        const sales = filteredTransactions.reduce((sum, t) => {
          const d = new Date(t.createdAt);
          return d.getUTCHours() === hour
            ? sum + (t.total ?? calculateTotal(t))
            : sum;
        }, 0);

        const label = new Date(Date.UTC(0, 0, 0, hour)).toLocaleString(
          "en-US",
          {
            hour: "numeric",
            hour12: true,
          },
        );

        data.push({ date: label, sales });
      }
    }

    if (filter === "week") {
      for (let i = 0; i < 7; i++) {
        const dayStart = new Date(dateRange.start);
        dayStart.setUTCDate(dayStart.getUTCDate() + i);
        const dayEnd = new Date(dayStart);
        dayEnd.setUTCDate(dayStart.getUTCDate() + 1);

        const sales = filteredTransactions.reduce((sum, t) => {
          const d = new Date(t.createdAt);
          return d >= dayStart && d < dayEnd
            ? sum + (t.total ?? calculateTotal(t))
            : sum;
        }, 0);

        data.push({
          date: dayStart.toLocaleDateString("en-US", { weekday: "short" }),
          sales,
        });
      }
    }

    if (filter === "month") {
      const start = new Date(dateRange.start);
      const end = new Date(dateRange.end);

      // number of days between start & end (inclusive)
      const days =
        Math.floor((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) +
        1;

      for (let i = 0; i < days; i++) {
        const dayStart = new Date(start);
        dayStart.setUTCDate(start.getUTCDate() + i);

        const dayEnd = new Date(dayStart);
        dayEnd.setUTCDate(dayStart.getUTCDate() + 1);

        const sales = filteredTransactions.reduce((sum, t) => {
          const d = new Date(t.createdAt);
          return d >= dayStart && d < dayEnd
            ? sum + (t.total ?? calculateTotal(t))
            : sum;
        }, 0);

        data.push({
          date: dayStart.getUTCDate().toString(),
          sales,
        });
      }
    }

    return data;
  }, [filteredTransactions, filter, dateRange]);

  /* -------------------- Profit & Loss -------------------- */

  // Expenses from Expenses component
  const [expenses, setExpenses] = useState<any[]>([]);

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(
          "https://tahatradersbackend.vercel.app/api/expenses",
          { headers: { Authorization: `Bearer ${token}` } },
        );
        const list: any[] = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data.expenses)
            ? res.data.expenses
            : Array.isArray(res.data.data)
              ? res.data.data
              : [];
        setExpenses(list);
      } catch (err) {
        console.error(err);
        toast.error("Failed to fetch expenses");
      }
    };
    fetchExpenses();
  }, []);

  const totalExpenses = useMemo(() => {
    return expenses.reduce((sum, e) => sum + e.amount, 0);
  }, [expenses]);

  const totalCOGS = useMemo(() => {
    return filteredTransactions.reduce((sum, t) => {
      return (
        sum +
        t.items.reduce(
          (s, i) => s + (i.product?.costPrice ?? 0) * (i.quantity ?? 0),
          0,
        )
      );
    }, 0);
  }, [filteredTransactions]);

  const stats = useMemo(() => {
    const t = filteredTransactions;

    const totalSales = t.reduce(
      (sum, tr) => sum + (tr.total ?? calculateTotal(tr)),
      0,
    );
    const totalOrders = t.length;
    const totalItems = t.reduce(
      (sum, tr) => sum + tr.items.reduce((s, i) => s + (i.quantity ?? 0), 0),
      0,
    );
    const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

    return { totalSales, totalOrders, totalItems, avgOrderValue };
  }, [filteredTransactions]);

  const totalRevenue = stats.totalSales; // already computed

  const salesByPayment = useMemo(() => {
    const map = new Map<string, number>();
    filteredTransactions.forEach((t) => {
      map.set(
        t.paymentMethod,
        (map.get(t.paymentMethod) || 0) + (t.total ?? calculateTotal(t)),
      );
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredTransactions]);

  // Top selling products
  const topProducts = useMemo(() => {
    const map = new Map<
      string,
      { name: string; quantity: number; revenue: number }
    >();
    filteredTransactions.forEach((t) => {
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
          revenue: existing.revenue + item.product.price * item.quantity,
        });
      });
    });

    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [filteredTransactions]);

  const COLORS_LIGHT = ["#FF6384", "#36A2EB", "#FFCE56", "#4BC0C0"];
  const COLORS_DARK = ["#FF6384", "#36A2EB", "#FFCE56", "#4BC0C0"]; // or darker/lighter variants

  const isDarkMode = document.documentElement.classList.contains("dark");
  const COLORS = isDarkMode ? COLORS_DARK : COLORS_LIGHT;

  const exportToCSV = useCallback(() => {
    if (filteredTransactions.length === 0) {
      toast.error("No data to export");
      return;
    }

    const headers = ["Date", "Time", "Items", "Payment Method", "Total"];
    const rows = filteredTransactions.map((t) => {
      const date = new Date(t.createdAt);
      return [
        date.toLocaleDateString(),
        date.toLocaleTimeString(),
        t.items.map((i) => `${i.product.name} x${i.quantity}`).join("; "),
        t.paymentMethod,
        (t.total ?? calculateTotal(t)).toFixed(2),
      ];
    });

    const csvContent = [headers, ...rows]
      .map((row) => row.join(","))
      .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sales-report-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported successfully");
  }, [filteredTransactions]);

  const exportToPDF = useCallback(() => {
    if (filteredTransactions.length === 0) {
      toast.error("No data to export");
      return;
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow popups to export PDF");
      return;
    }

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Sales Report</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        h1 { color: #333; }
        .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
        .stat { background: #f5f5f5; padding: 16px; border-radius: 8px; }
        .stat-label { font-size: 12px; color: #666; }
        .stat-value { font-size: 24px; font-weight: bold; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background: #f5f5f5; }
        .section { margin-top: 32px; }
        @media print { body { print-color-adjust: exact; } }
      </style>
    </head>
    <body>
      <h1>Sales Report - ${new Date().toLocaleDateString()}</h1>
      <div class="stats">
        <div class="stat"><div class="stat-label">Total Sales</div><div class="stat-value">Rs ${stats.totalSales.toFixed(2)}</div></div>
        <div class="stat"><div class="stat-label">Items Sold</div><div class="stat-value">${stats.totalItems}</div></div>
        <div class="stat"><div class="stat-label">Total Orders</div><div class="stat-value">${stats.totalOrders}</div></div>
        <div class="stat"><div class="stat-label">Avg Order Value</div><div class="stat-value">Rs ${stats.avgOrderValue.toFixed(2)}</div></div>
      </div>

      <div class="section">
        <h2>Top Products</h2>
        <table>
          <thead><tr><th>Product</th><th>Quantity</th><th>Revenue</th></tr></thead>
          <tbody>${topProducts.map((p) => `<tr><td>${p.name}</td><td>${p.quantity}</td><td>Rs ${p.revenue.toFixed(2)}</td></tr>`).join("")}</tbody>
        </table>
      </div>

      <div class="section">
        <h2>Transaction History</h2>
        <table>
          <thead><tr><th>Date</th><th>Payment</th><th>Total</th></tr></thead>
          <tbody>${filteredTransactions.map((t) => `<tr><td>${new Date(t.createdAt).toLocaleString()}</td><td>${t.paymentMethod}</td><td>Rs ${(t.total ?? calculateTotal(t)).toFixed(2)}</td></tr>`).join("")}</tbody>
        </table>
      </div>
    </body>
    </html>
  `;

    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
    };
    toast.success("PDF ready for printing");
  }, [filteredTransactions, stats, topProducts]);

  const grossProfit = totalRevenue - totalCOGS;

  // If grossProfit - totalExpenses < 0, it's a loss
  const netProfit = Math.max(0, grossProfit - totalExpenses);
  const netLoss = Math.min(0, grossProfit - totalExpenses);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold">Sales Reports</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportToCSV}>
              <Download className="w-4 h-4 mr-2" />
              CSV
            </Button>
            <Button variant="outline" onClick={exportToPDF}>
              <FileText className="w-4 h-4 mr-2" />
              PDF
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-muted-foreground">
            Overview
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowStats(!showStats)}
            className="text-muted-foreground"
          >
            {showStats ? (
              <EyeOff className="w-4 h-4 mr-2" />
            ) : (
              <Eye className="w-4 h-4 mr-2" />
            )}
            {showStats ? "Hide" : "Show"} Stats
          </Button>
        </div>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Filter Buttons */}
          <div className="flex gap-2 bg-secondary p-1 rounded-lg shadow-sm">
            {(["day", "week", "month"] as const).map((f) => (
              <Button
                key={f}
                variant={filter === f ? "default" : "outline"}
                onClick={() => {
                  setFilter(f);
                  setPeriodOffset((prev) => ({ ...prev, [f]: 0 })); // reset offset
                  setSelectedDate(new Date()); // reset selected date
                }}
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
            {/* Reset */}
            <Button
              onClick={() => {
                setCustomRange({ from: null, to: null });
                setPeriodOffset((prev) => ({ ...prev, [filter]: 0 }));
                toast.success("Custom range cleared");
              }}
              className="px-4 py-1 bg-primary"
            >
              Reset
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {dateRange.label} Sales
              </CardTitle>

              <DollarSign className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {showStats ? `Rs ${stats.totalSales.toFixed(2)}` : "••••••"}
              </div>
              <p className="text-xs text-muted-foreground">
                {showStats ? `${stats.totalOrders} orders` : "••••"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Items Sold Today
              </CardTitle>
              <ShoppingCart className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {showStats ? stats.totalItems : "••••"}
              </div>
              <p className="text-xs text-muted-foreground">products</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Revenue
              </CardTitle>
              <TrendingUp className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {showStats ? `Rs ${stats.totalSales.toFixed(2)}` : "••••••"}
              </div>
              <p className="text-xs text-muted-foreground">all time</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Avg Order Value
              </CardTitle>
              <Users className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {showStats ? `Rs ${stats.avgOrderValue.toFixed(2)}` : "••••••"}
              </div>
              <p className="text-xs text-muted-foreground">per transaction</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>
                {filter === "day"
                  ? "Hourly Sales"
                  : filter === "week"
                    ? "Weekly Sales"
                    : "Monthly Sales"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dailySales}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(220, 14%, 22%)"
                  />
                  <XAxis dataKey="date" stroke="hsl(215, 20%, 55%)" />
                  <YAxis stroke="hsl(215, 20%, 55%)" />
                 
                    <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(220,18%,13%)",
                      border: "1px solid hsl(220,14%,22%)",
                      borderRadius: "8px",
                      color: "white",
                    }}
                  />

                  <Bar
                    dataKey="sales"
                    fill="hsl(174, 72%, 46%)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment Methods</CardTitle>
            </CardHeader>
            <CardContent>
              {salesByPayment.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={salesByPayment}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(2)}%`
                      }
                      onMouseEnter={(data, index, e) => {
                        e.target.setAttribute("fill", "#ff9f43"); // brighter/darker color
                      }}
                      onMouseLeave={(data, index, e) => {
                        e.target.setAttribute(
                          "fill",
                          COLORS[index % COLORS.length],
                        );
                      }}
                    >
                      {salesByPayment.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(220, 18%, 13%)", // dark background
                        border: "1px solid hsl(220, 14%, 22%)",
                        borderRadius: "8px",
                        padding: "8px",
                      }}
                      itemStyle={{ color: "#fff" }} // <-- text color
                      formatter={(value: number) => [
                        `Rs ${value.toFixed(2)}`,
                        "Sales",
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                  No data available
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>COGS</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-orange-500">
              Rs {totalCOGS.toFixed(2)}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Gross Profit</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-green-600">
              Rs {grossProfit.toFixed(2)}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Expenses</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-red-500">
              Rs {totalExpenses.toFixed(2)}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Net Profit / Loss</CardTitle>
            </CardHeader>
            <CardContent
              className={`text-2xl font-bold ${
                netLoss < 0 ? "text-red-600" : "text-blue-600"
              }`}
            >
              {netLoss < 0
                ? `Loss Rs ${Math.abs(netLoss).toFixed(2)}`
                : `Profit Rs ${netProfit.toFixed(2)}`}
            </CardContent>
          </Card>
        </div>

        {/* Top Products Table */}
        <div className="grid grid-cols-1 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Top Selling Products</CardTitle>
            </CardHeader>
            <CardContent>
              {topProducts.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topProducts.map((product, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">
                          {product.name}
                        </TableCell>
                        <TableCell className="text-right">
                          {product.quantity}
                        </TableCell>
                        <TableCell className="text-right text-primary font-medium">
                          Rs {product.revenue.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  No data available
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Sales;
