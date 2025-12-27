import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CartItem, PaymentMethod } from '@/types/pos';
import { CheckCircle2, Printer, Receipt, MessageCircle } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '@/contexts/authContext';

interface CheckoutDialogProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  paymentMethod: PaymentMethod;
  transactionId: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  orderTakerName?: string;
  mode?: 'sale' | 'return'

}

const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: 'Cash',
  card: 'online',
  credit: 'Credit',
};

export function CheckoutDialog({
  open,
  onClose,
  items,
  paymentMethod,
  transactionId,
  customerName,
  customerPhone,
  customerAddress,
  orderTakerName = 'Staff',
  mode = 'sale',
}: CheckoutDialogProps) {

  const amount = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const { user } = useAuth();
  const [ledgerUrl, setLedgerUrl] = useState<string | null>(null);


  function generateInvoiceNo() {
    return `INV-${Date.now().toString().slice(-6)}`;
  }

  const [storeName, setStoreName] = useState('');
  const [storeSubName, setStoreSubName] = useState('');
  const [billInfo, setBillInfo] = useState('');
  const [storeLogo, setStoreLogo] = useState<string | null>(null);
  const [storePhone, setStorePhone] = useState('');

  useEffect(() => {
    const fetchStoreInfo = async () => {
      try {
        const res = await axios.get('https://tahatradersbackend.vercel.app/api/store', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        if (res.data) {
          setStoreName(res.data.name || '');
          setStorePhone(res.data.phone || '');
          setStoreSubName(res.data.subName || '');
          setBillInfo(res.data.billInfo || '');
          setStoreLogo(res.data.logo || null);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchStoreInfo();
    // Poll every 5 seconds to get updates dynamically
    const interval = setInterval(fetchStoreInfo, 1000);
    return () => clearInterval(interval);
  }, []);
  // --------------------- Print Receipt ---------------------
  const printReceipt = useCallback((transactionIdOverride?: string) => {
    const tId = transactionIdOverride || transactionId;
    const printWindow = window.open('', '_blank', 'width=300,height=600');
    if (!printWindow) return toast.error('Please allow popups to print receipt');

    const now = new Date();
    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Receipt</title>
  <style>
    @page { size: auto; margin: 0; }
    body {
      font-family: 'Courier New', monospace;
      width: 58mm;
      margin: 0 auto;
      padding: 10px;
      text-align: center;
    }
    .store-name { font-size: 16px; font-weight: bold; margin: 2px 0; }
    .store-info { font-size: 12px; margin: 2px 0; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; font-weight: bold; margin-top: 10px; }
    td { padding: 2px 0; }
    .separator { border-top: 1px dashed #000; margin: 4px 0; }
    .footer { display: flex; flex-direction: column; justify-content: center; align-items: center; font-size: 11px; margin-top: 8px; }
    .footer p { margin: 2px 0; font-weight: bold; }
    .date-time { font-size: 12px; margin-bottom: 5px; }
    .total-row { font-weight: bold; font-size: 14px; }
    .end-of-bill { page-break-after: always; }
  .footerthing {
     display: flex; 
        flex-direction: column;
        justify-content: center; 
        align-items: center; 
        font-size: 11px; 
        margin-top: 8px; 
  }
  .footerthing p {
    margin: 0;
    font-weight: bold;
  }
  </style>
</head>
<body>
   ${storeLogo ? `<img src="${storeLogo}" style="width:90px; margin-bottom:2px;" />` : ''}
 <div class="store-name">${storeName || 'STORE NAME'}</div>
  <div class="store-info">${storeSubName || 'Store Subname'}</div>

  <div class="store-info">${storePhone || 'Store Phone'}</div>
  <div class="separator"></div>
  <div class="date-time">
    <span>Date: ${now.toLocaleDateString()}</span> | 
    <span>Time: ${now.toLocaleTimeString()}</span>
  </div>
  <div>
  ${mode === 'return' ? 'RETURN' : 'SALE'} • HB-${tId.slice(-3)}
</div>

  
  <div class="separator"></div>

  <table>
    <thead>
      <tr>
        <td style="text-align:left;">Item</td>
        <td style="text-align:center;">Qty</td>
        <td style="text-align:right;">Amount</td>
      </tr>
    </thead>
    <tbody>
      ${items.map(item => `
        <tr>
          <td style="text-align:left;">${item.product.name}</td>
          <td style="text-align:center;">${item.quantity}</td>
          <td style="text-align:right;">Rs ${(item.product.price * item.quantity).toFixed()}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="separator"></div>
  <div class="total-row">
    <div style="display:flex; justify-content:space-between; font-weight:bold;">
     <span>${mode === 'return' ? 'RETURN' : 'SALE'} • HB-${tId.slice(-3)}</span>

      <span>Rs ${amount.toFixed()}</span>
    </div>
   ${mode !== 'return'
        ? `<div style="display:flex; justify-content:space-between;">
       <span>Payment:</span>
       <span>${paymentMethodLabels[paymentMethod]}</span>
     </div>`
        : ''
      }

  </div>

  <div class="separator"></div>
 <div class="footer">
  ${billInfo
        ? `<ul style="list-style-type: disc; padding-left: 20px; text-align: left; margin: 2px 0; font-weight: bold;">
         ${billInfo.split('\n').map(line => `<li>${line}</li>`).join('')}
       </ul>`
        : ''}
  <p>Thank you for shopping with us!</p>
</div>

  <div class="footerthing"> <p>Powered By: <b>Egency Digital</b></p>
      <p>Contact: <b>0325 0525254</b></p></div>
  <div class="end-of-bill"></div>
   <script>
      window.onload = () => {
        window.print();
        setTimeout(() => window.close(), 1000);
      };
    </script>
</body>
</html>
`;


    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
      printWindow.onafterprint = () => printWindow.close();
    };
    toast.success('Receipt sent to printer');
  }, [items, amount, transactionId, storeLogo, storeName, storePhone, storeSubName, paymentMethod]);



  // --------------------- Generate WhatsApp Ledger Link ---------------------
  const sendLedgerWhatsapp = useCallback(async (transactionId: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post('https://tahatradersbackend.vercel.app/api/ledger/send', { orderId: transactionId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const url = res.data.url;
      setLedgerUrl(url);
      toast.success('WhatsApp ledger link ready!');
      window.open(url, '_blank');
    } catch (err) {
      console.error('Ledger WhatsApp Error:', err);
      toast.error('Failed to generate WhatsApp ledger link');
    }
  }, []);

  // --------------------- Handle Print + Ledger ---------------------
  const handleCompleteTransaction = useCallback(async () => {
    if (!transactionId) {
      toast.error('Transaction ID is missing');
      return;
    }

    // Print receipt
    printReceipt(transactionId);

    // Send WhatsApp ledger link
    await sendLedgerWhatsapp(transactionId);
  }, [transactionId, printReceipt, sendLedgerWhatsapp]);

  const emailReceipt = useCallback(() => toast.info('Email receipt feature coming soon'), []);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-md">
        <DialogHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-success/20 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-10 h-10 text-success" />
          </div>
          <DialogTitle>
            {mode === 'return' ? 'Refund Successful!' : 'Payment Successful!'}
          </DialogTitle>


          <DialogDescription className="text-muted-foreground">
            Transaction #{transactionId}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div className="bg-secondary rounded-lg p-3 space-y-2 max-h-40 overflow-auto">
            {items.map((item) => (
              <div key={item.product._id} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{item.quantity}x {item.product.name}</span>
                <span className="text-foreground">Rs {(item.product.price * item.quantity).toFixed()}</span>
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex justify-between text-lg font-bold">
              <span>{mode === 'return' ? 'Refund Amount' : 'Total'}</span>
              <span className="text-primary">Rs {amount.toFixed()}</span>
            </div>

            {mode !== 'return' && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Payment Method</span>
                <span className="text-foreground">
                  {paymentMethodLabels[paymentMethod]}
                </span>
              </div>
            )}
          </div>


          <div className="flex gap-2 pt-4">
            <Button variant="secondary" className="flex-1" onClick={emailReceipt}>
              <Receipt className="w-4 h-4 mr-2" /> Email Receipt
            </Button>
            <Button variant="secondary" className="flex-1" onClick={handleCompleteTransaction}>
              <Printer className="w-4 h-4 mr-2" /> Print & Send Ledger
            </Button>
          </div>

          <Button variant="default" className="w-full" onClick={onClose}>
            {mode === 'return' ? 'New Return' : 'New Sale'}
          </Button>

        </div>
      </DialogContent>
    </Dialog>
  );
}
