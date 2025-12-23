import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const ExpensesNew = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    category: 'Guests',
    amount: '',
    note: '',
  });

  const submit = async () => {
    if (!form.title || !form.amount) {
      toast.error('Title & amount required');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post(
        'http://localhost:5000/api/expenses',
        { ...form, amount: Number(form.amount) },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success('Expense added');
      navigate('/expenses');
    } catch {
      toast.error('Failed to add expense');
    }
  };

  return (
    <div className="min-h-screen p-6 flex justify-center items-start">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Add Expense</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <input
            placeholder="Expense title"
            className="w-full border p-2 rounded"
            onChange={e => setForm({ ...form, title: e.target.value })}
          />
          <select
            className="w-full border p-2 rounded"
            onChange={e => setForm({ ...form, category: e.target.value })}
          >
            <option>Guests</option>
            <option>Office</option>
            <option>Food</option>
            <option>Misc</option>
          </select>
          <input
            type="number"
            placeholder="Amount"
            className="w-full border p-2 rounded"
            onChange={e => setForm({ ...form, amount: e.target.value })}
          />
          <textarea
            placeholder="Note (optional)"
            className="w-full border p-2 rounded"
            onChange={e => setForm({ ...form, note: e.target.value })}
          />
          <Button className="w-full" onClick={submit}>
            Save Expense
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default ExpensesNew;
