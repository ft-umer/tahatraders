// ExpensesNew.tsx
import { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ExpensesNewProps {
  onSuccess: () => void;
  onClose: () => void;
}

const ExpensesNew: React.FC<ExpensesNewProps> = ({ onSuccess, onClose }) => {
  const [form, setForm] = useState({
    title: '',
    category: '', // ✅ manual category
    amount: '',
    note: '',
  });

  const submit = async () => {
    if (!form.title || !form.amount || !form.category) {
      toast.error('Title, category & amount required');
      return;
    }

    try {
      const token = localStorage.getItem('token');

      await axios.post(
        'https://tahatradersbackend.vercel.app/api/expenses',
        {
          ...form,
          amount: Number(form.amount),
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success('Expense added');
      onSuccess(); // refresh list
      onClose();   // close modal
    } catch {
      toast.error('Failed to add expense');
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Add Expense</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <input
          placeholder="Expense title"
          className="w-full border p-2 rounded"
          value={form.title}
          onChange={e => setForm({ ...form, title: e.target.value })}
        />

        {/* ✅ Manual Category */}
        <input
          placeholder="Category (e.g. Rent, Fuel, Repair)"
          className="w-full border p-2 rounded"
          value={form.category}
          onChange={e => setForm({ ...form, category: e.target.value })}
        />

        <input
          type="number"
          placeholder="Amount"
          className="w-full border p-2 rounded"
          value={form.amount}
          onChange={e => setForm({ ...form, amount: e.target.value })}
        />

        <textarea
          placeholder="Note (optional)"
          className="w-full border p-2 rounded"
          value={form.note}
          onChange={e => setForm({ ...form, note: e.target.value })}
        />

        <div className="flex gap-2">
          <Button className="w-full" onClick={submit}>
            Save Expense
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
