import { useMemo } from 'react';
import { Transaction } from '@/types/pos';

export const useSalesData = (
  transactions: Transaction[],
  dateRange: { start: Date; end: Date }
) => {
  const calculateTotal = (t: Transaction) =>
    t.items.reduce(
      (sum, i) => sum + (i.product?.price ?? 0) * (i.quantity ?? 0),
      0
    );

  const filteredSales = useMemo(() => {
    return transactions.filter(t => {
      const d = new Date(t.createdAt);
      return d >= dateRange.start && d <= dateRange.end;
    });
  }, [transactions, dateRange]);

  const totalSales = useMemo(
    () =>
      filteredSales.reduce(
        (sum, t) => sum + (t.total ?? calculateTotal(t)),
        0
      ),
    [filteredSales]
  );

  return {
    filteredSales,
    totalSales,
  };
};
