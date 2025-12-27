import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { CategorySidebar } from '@/components/pos/CategorySidebar';

const StoreInfo = () => {
    const [storeName, setStoreName] = useState('');
    const [storeSubName, setStoreSubName] = useState('');
    const [storeLogo, setStoreLogo] = useState<File | string | null>(null);
    const [storePhone, setStorePhone] = useState('');
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [billInfo, setBillInfo] = useState(''); // NEW: Bill info / instructions
    const [loading, setLoading] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState('store');

    // Fetch existing store info
    useEffect(() => {
        const fetchStoreInfo = async () => {
            try {
                const res = await axios.get('https://tahatradersbackend.vercel.app/api/store', {
                    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                });
                setStoreName(res.data.name || '');
                setStoreSubName(res.data.subName || '');
                setStorePhone(res.data.phone || '');
                setStoreLogo(res.data.logo || null);
                setLogoPreview(res.data.logo || null);
                setBillInfo(res.data.billInfo || ''); // NEW
            } catch (err: any) {
                console.error(err);
                toast.error('Failed to fetch store info');
            }
        };
        fetchStoreInfo();
    }, []);

    const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setStoreLogo(file);

        const previewURL = URL.createObjectURL(file);
        setLogoPreview(previewURL);
    };

    const handleSave = async () => {
        if (!storeName) {
            toast.error('Store name is required');
            return;
        }

        const formData = new FormData();
        formData.append('name', storeName);
        formData.append('subName', storeSubName);
        formData.append('phone', storePhone);
        formData.append('billInfo', billInfo); // NEW
        if (storeLogo instanceof File) formData.append('logo', storeLogo);

        setLoading(true);
        try {
            const res = await axios.put('https://tahatradersbackend.vercel.app/api/store', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                }
            });

            toast.success('Store info updated successfully!');
            setStoreLogo(res.data.logo);
            setStoreSubName(res.data.subName || '');
            setStorePhone(res.data.phone || '');
            setLogoPreview(res.data.logo);
            setBillInfo(res.data.billInfo || '');
        } catch (err: any) {
            if (err.response?.status === 404) {
                try {
                    const resCreate = await axios.post('https://tahatradersbackend.vercel.app/api/store', formData, {
                        headers: {
                            'Content-Type': 'multipart/form-data',
                            Authorization: `Bearer ${localStorage.getItem('token')}`
                        }
                    });
                    toast.success('Store info created successfully!');
                    setStoreLogo(resCreate.data.logo);
                    setStoreSubName(resCreate.data.subName || '');
                    setStorePhone(resCreate.data.phone || '');
                    setLogoPreview(resCreate.data.logo);
                    setBillInfo(resCreate.data.billInfo || '');
                } catch (err2: any) {
                    console.error(err2);
                    toast.error(err2.response?.data?.message || 'Failed to create store info');
                }
            } else {
                console.error(err);
                toast.error(err.response?.data?.message || 'Failed to update store info');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-grid bg-background">
            {/* Sidebar */}
            <CategorySidebar
                selectedCategory={selectedCategory}
                onSelectCategory={(cat) => setSelectedCategory(cat)}
                handleBarcodeScan={() => { }}
            />

            {/* Main Content */}
            <div className="overflow-auto p-6">
                <div className="max-w-2xl">
                    <h1 className="text-2xl font-bold mb-6">Manage Store Info</h1>

                    <div className="space-y-4">
                        <div>
                            <Label>Store Name</Label>
                            <Input
                                value={storeName}
                                onChange={(e) => setStoreName(e.target.value)}
                                placeholder="Enter store name"
                            />
                        </div>

                        <div>
                            <Label>Sub Name</Label>
                            <Input
                                value={storeSubName}
                                onChange={(e) => setStoreSubName(e.target.value)}
                                placeholder="Enter store sub name"
                            />
                        </div>
                        <div>
                            <Label>Store Contact</Label>
                            <Input
                                value={storePhone}
                                onChange={(e) => setStorePhone(e.target.value)}
                                placeholder="Enter store contact number"
                            />
                        </div>
                        {/* NEW BILL INFO SECTION */}
                        <div>
                            <Label>Bill Instructions / Notes / Warnings</Label>
                            <Textarea
                                value={billInfo}
                                onChange={(e) => setBillInfo(e.target.value)}
                                placeholder="Enter any instructions, warnings, or notes to appear on bills"
                                rows={4}
                            />
                        </div>

                        <div>
                            <Label>Store Logo</Label>
                            <Input type="file" accept="image/*" onChange={handleLogoChange} />
                            {logoPreview && (
                                <img
                                    src={logoPreview}
                                    alt="Store Logo"
                                    className="w-32 h-32 object-cover rounded-md mt-2"
                                />
                            )}
                        </div>


                        <Button onClick={handleSave} disabled={loading}>
                            {loading ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StoreInfo;
