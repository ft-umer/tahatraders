import { useMemo } from 'react';

type Expense = {
  amount: number;
  createdAt: string;
  title: string;
};

export const useExpenseData = (
  expenses: Expense[],
  dateRange: { start: Date; end: Date }
) => {
  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => {
      const d = new Date(e.createdAt);
      return d >= dateRange.start && d <= dateRange.end;
    });
  }, [expenses, dateRange]);

  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  return {
    filteredExpenses,
    totalExpenses,
  };
};
