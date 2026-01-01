// SalesTable.tsx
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

type Product = {
  name: string;
  quantity: number;
  revenue: number;
};

interface SalesTableProps {
  topProducts: Product[];
  pageSize?: number; // optional
}

const SalesTable: React.FC<SalesTableProps> = ({
  topProducts,
  pageSize = 5,
}) => {
  const [currentPage, setCurrentPage] = useState(1);

  // ✅ Enforce minimum 5 items
  const effectivePageSize = Math.max(pageSize, 5);

  const totalPages = Math.ceil(topProducts.length / effectivePageSize);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * effectivePageSize;
    return topProducts.slice(start, start + effectivePageSize);
  }, [topProducts, currentPage, effectivePageSize]);

  if (!topProducts.length) {
    return (
      <p className="py-6 text-center text-muted-foreground">
        No sales data available
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Product</TableHead>
            <TableHead className="text-right">Qty</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedProducts.map((product, i) => (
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages, p + 1))
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesTable;
