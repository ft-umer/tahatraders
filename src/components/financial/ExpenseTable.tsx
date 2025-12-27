import React, { useMemo, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';

type Expense = {
  _id: string;
  title: string;
  category: string;
  amount: number;
  createdAt: string;
};

interface ExpensesTableProps {
  expenses: Expense[];
  loading: boolean;
  pageSize?: number; // optional
}

const ExpensesTable: React.FC<ExpensesTableProps> = ({
  expenses,
  loading,
  pageSize = 8,
}) => {
  const effectivePageSize = Math.max(pageSize, 5);

  const [currentPage, setCurrentPage] = useState(1);

const totalPages = Math.ceil(expenses.length / effectivePageSize);

const paginatedExpenses = useMemo(() => {
  const start = (currentPage - 1) * effectivePageSize;
  return expenses.slice(start, start + effectivePageSize);
}, [expenses, currentPage, effectivePageSize]);


  if (loading)
    return (
      <p className="py-6 text-center text-muted-foreground">
        Loading expenses...
      </p>
    );

  if (!expenses.length)
    return (
      <p className="py-6 text-center text-muted-foreground">
        No expenses found
      </p>
    );

  return (
    <div className="space-y-4">
      {/* Table */}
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
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Page {currentPage} of {totalPages}
        </p>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => p - 1)}
          >
            Previous
          </Button>

          {Array.from({ length: totalPages }).map((_, i) => (
            <Button
              key={i}
              size="sm"
              variant={currentPage === i + 1 ? 'default' : 'outline'}
              onClick={() => setCurrentPage(i + 1)}
            >
              {i + 1}
            </Button>
          ))}

          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ExpensesTable;
