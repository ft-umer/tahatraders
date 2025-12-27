import { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2, Pencil, Trash2, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from '@/components/ui/dialog';

interface Customer {
    _id: string;
    name: string;
    phone: string;
    address?: string;
}
interface CustomersProps {
    onCustomerAdded?: (customer: Customer) => void;
    onCustomerUpdated?: (customer: Customer) => void;
    onCustomerDeleted?: (id: string) => void;
    openAddDialog: boolean;
    setOpenAddDialog: (open: boolean) => void;
    showList?: boolean; // NEW: only show list if true
}


const Customers = ({ onCustomerAdded, onCustomerUpdated, onCustomerDeleted, openAddDialog, showList,
    setOpenAddDialog }: CustomersProps) => {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loading, setLoading] = useState(true);

    // Form state
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [saving, setSaving] = useState(false);
    const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);

    // Modal state
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    // Track deleting state per customer
    const [deletingIds, setDeletingIds] = useState<string[]>([]);

    // Fetch customers
    const fetchCustomers = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get('https://tahatradersbackend.vercel.app/api/customers', {
                headers: { Authorization: `Bearer ${token}` },
            });
            setCustomers(res.data);
        } catch (err) {
            console.error(err);
            toast.error('Failed to fetch customers');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, []);

    // Add or update customer
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !phone.trim()) {
            toast.error('Name and Phone are required');
            return;
        }

        setSaving(true);
        const token = localStorage.getItem('token');

        try {
            let res;
            if (editingCustomerId) {
                res = await axios.put(
                    `https://tahatradersbackend.vercel.app/api/customers/${editingCustomerId}`,
                    { name, phone, address },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                toast.success('Customer updated successfully');
                setEditingCustomerId(null);
            } else {
                res = await axios.post(
                    'https://tahatradersbackend.vercel.app/api/customers',
                    { name, phone, address },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                toast.success('Customer added successfully');
                // Notify parent to add new customer to select
                if (onCustomerAdded) onCustomerAdded(res.data);
            }

            setName('');
            setPhone('');
            setAddress('');
            fetchCustomers();
            setIsDialogOpen(false); // close dialog after saving
        } catch (err) {
            console.error(err);
            toast.error('Failed to save customer');
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (customer: Customer) => {
        setEditingCustomerId(customer._id);
        setName(customer.name);
        setPhone(customer.phone);
        setAddress(customer.address || '');
        setOpenAddDialog(true); // ✅ open the dialog properly
    };


    const handleDelete = async (customerId: string) => {
        setDeletingIds(prev => [...prev, customerId]);
        let res;
        try {
            const token = localStorage.getItem('token');
            res = await axios.delete(`https://tahatradersbackend.vercel.app/api/customers/${customerId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setCustomers(prev => prev.filter(c => c._id !== customerId));
            if (onCustomerDeleted) onCustomerDeleted(customerId);


            toast.success('Customer deleted successfully');
        } catch (err) {
            console.error(err);
            toast.error('Failed to delete customer');
        } finally {
            setDeletingIds(prev => prev.filter(id => id !== customerId));
        }
    };

    return (
        <main className="flex-1 overflow-auto p-4 bg-background space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Customers</h2>

                {/* Button to open Add Customer dialog */}
                <Button
                    variant="outline"
                    onClick={() => {
                        setEditingCustomerId(null);
                        setName('');
                        setPhone('');
                        setAddress('');
                        setOpenAddDialog(true); // use prop function
                    }}
                >
                    <Plus className="w-4 h-4 mr-1" /> Add Customer
                </Button>

            </div>

            {/* Customer List */}
            <Card className="overflow-x-auto">
                {loading ? (
                    <p className="p-4">Loading customers...</p>
                ) : (
                    <table className="w-full table-auto border-collapse">
                        <thead>
                            <tr className="bg-muted text-muted-foreground">
                                <th className="px-4 py-2 border">Name</th>
                                <th className="px-4 py-2 border">Phone</th>
                                <th className="px-4 py-2 border">Address</th>
                                <th className="px-4 py-2 border">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="text-center py-4">No customers found</td>
                                </tr>
                            ) : (
                                customers.map(customer => (
                                    <tr key={customer._id} className="hover:bg-muted/50">
                                        <td className="px-4 py-2 border">{customer.name}</td>
                                        <td className="px-4 py-2 border">{customer.phone}</td>
                                        <td className="px-4 py-2 border">{customer.address || '-'}</td>
                                        <td className="px-4 py-2 border flex gap-2">
                                            <Button size="icon" variant="outline" onClick={() => handleEdit(customer)}>
                                                <Pencil className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                size="icon"
                                                variant="destructive"
                                                onClick={() => handleDelete(customer._id)}
                                                disabled={deletingIds.includes(customer._id)}
                                            >
                                                {deletingIds.includes(customer._id) ? <Loader2 className='w-4 h-4' /> : <Trash2 className="w-4 h-4" />}
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </Card>

            {/* Add/Edit Customer Dialog */}
            <Dialog open={openAddDialog} onOpenChange={setOpenAddDialog}>


                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingCustomerId ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
                    </DialogHeader>
                    <form className="space-y-3 mt-2" onSubmit={handleSubmit}>
                        <div>
                            <label className="block text-sm font-medium mb-1">Name*</label>
                            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Customer Name" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Phone*</label>
                            <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone Number" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Address</label>
                            <Textarea value={address} onChange={e => setAddress(e.target.value)} placeholder="Address (optional)" />
                        </div>
                        <div className="flex justify-end gap-2">
                            <DialogClose asChild>
                                <Button variant="outline">Cancel</Button>
                            </DialogClose>
                            <Button type="submit" disabled={saving}>
                                {saving ? 'Saving...' : editingCustomerId ? 'Update' : 'Add'}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </main>
    );
};

export default Customers;
