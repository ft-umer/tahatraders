// ExpensesNew.tsx
import { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Expense {
  _id: string;
  title: string;
  category: string;
  amount: number;
  note?: string;
}

interface ExpensesNewProps {
  onSuccess: () => void;
  onClose: () => void;
  expense?: Expense | null; // 👈 ADD THIS
}

const ExpensesNew: React.FC<ExpensesNewProps> = ({
  onSuccess,
  onClose,
  expense,
}) => {
  const [form, setForm] = useState({
    title: '',
    category: '',
    amount: '',
    note: '',
  });

  /* --------------------------------
     Prefill when editing
  -------------------------------- */
  useEffect(() => {
    if (expense) {
      setForm({
        title: expense.title,
        category: expense.category,
        amount: String(expense.amount),
        note: expense.note || '',
      });
    }
  }, [expense]);

  const submit = async () => {
    if (!form.title || !form.amount || !form.category) {
      toast.error('Title, category & amount required');
      return;
    }

    try {
      const token = localStorage.getItem('token');

      const payload = {
        ...form,
        amount: Number(form.amount),
      };

      if (expense?._id) {
        // ✏️ EDIT
        await axios.put(
          `https://tahatradersbackend.vercel.app/api/expenses/${expense._id}`,
          payload,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        toast.success('Expense updated');
      } else {
        // ➕ ADD
        await axios.post(
          'https://tahatradersbackend.vercel.app/api/expenses',
          payload,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        toast.success('Expense added');
      }

      onSuccess();
      onClose();
    } catch {
      toast.error('Failed to save expense');
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>
          {expense ? 'Edit Expense' : 'Add Expense'}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
       <input
  placeholder="Expense title"
  className="w-full rounded border px-3 py-2
    bg-background text-foreground
    border-border
    focus:outline-none focus:ring-2 focus:ring-primary
    dark:bg-background-dark dark:text-foreground-dark dark:border-border-dark"
  value={form.title}
  onChange={(e) => setForm({ ...form, title: e.target.value })}
/>

<input
  placeholder="Category (e.g. Rent, Fuel, Repair)"
  className="w-full rounded border px-3 py-2
    bg-background text-foreground
    border-border
    focus:outline-none focus:ring-2 focus:ring-primary
    dark:bg-background-dark dark:text-foreground-dark dark:border-border-dark"
  value={form.category}
  onChange={(e) => setForm({ ...form, category: e.target.value })}
/>

<input
  type="number"
  placeholder="Amount"
  className="w-full rounded border px-3 py-2
    bg-background text-foreground
    border-border
    focus:outline-none focus:ring-2 focus:ring-primary
    dark:bg-background-dark dark:text-foreground-dark dark:border-border-dark"
  value={form.amount}
  onChange={(e) => setForm({ ...form, amount: e.target.value })}
/>

<textarea
  placeholder="Note (optional)"
  className="w-full rounded border px-3 py-2
    bg-background text-foreground
    border-border
    focus:outline-none focus:ring-2 focus:ring-primary
    dark:bg-background-dark dark:text-foreground-dark dark:border-border-dark"
  value={form.note}
  onChange={(e) => setForm({ ...form, note: e.target.value })}
/>


        <div className="flex gap-2">
          <Button className="w-full" onClick={submit}>
            {expense ? 'Update Expense' : 'Save Expense'}
          </Button>
          <Button variant="outline" className="w-full" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ExpensesNew;
