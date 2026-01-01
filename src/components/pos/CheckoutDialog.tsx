import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CartItem, PaymentMethod } from "@/types/pos";
import { CheckCircle2, Printer, Receipt, MessageCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "@/contexts/authContext";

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
  mode?: "sale" | "return";
}

const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: "Cash",
  online: "Online",
  split: "Split",
  credit: "Credit",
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
  orderTakerName = "Staff",
  mode = "sale",
}: CheckoutDialogProps) {
  const amount = items.reduce(
    (sum, item) => sum + (item.total ?? item.product.price * item.quantity),
    0
  );

  const { user } = useAuth();
  const [ledgerUrl, setLedgerUrl] = useState<string | null>(null);

  function generateInvoiceNo() {
    return `INV-${Date.now().toString().slice(-6)}`;
  }

  const [storeName, setStoreName] = useState("");
  const [storeSubName, setStoreSubName] = useState("");
  const [billInfo, setBillInfo] = useState("");
  const [storeLogo, setStoreLogo] = useState<string | null>(null);
  const [storePhone, setStorePhone] = useState("");
  const [cash, setCash] = useState(0);
  const [online, setOnline] = useState(0);
  const [credit, setCredit] = useState(0);
  const [paymentLoaded, setPaymentLoaded] = useState(false);

  useEffect(() => {
    const fetchStoreInfo = async () => {
      try {
        const res = await axios.get(
          "https://tahatradersbackend.vercel.app/api/store",
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        if (res.data) {
          setStoreName(res.data.name || "");
          setStorePhone(res.data.phone || "");
          setStoreSubName(res.data.subName || "");
          setBillInfo(res.data.billInfo || "");
          setStoreLogo(res.data.logo || null);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchStoreInfo();
  }, []);

  useEffect(() => {
    if (!transactionId) return;

    setPaymentLoaded(false);

    axios
      .get(
        `https://tahatradersbackend.vercel.app/api/transactions/${transactionId}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      )
      
      .then((res) => {
        setCash(res.data.cash || 0);
        setOnline(res.data.online || 0);
        setCredit(res.data.credit || 0);
        setPaymentLoaded(true);
      })
      .catch(() => setPaymentLoaded(true));
  }, [transactionId]);
  
  
  
  

  // --------------------- Print Receipt ---------------------
  const openBillInNewTab = useCallback(() => {
    const win = window.open("", "_blank");
    if (!win) {
      toast.error("Popup blocked");
      return;
    }

    const now = new Date();

    // ✅ 1️⃣ BUILD ITEMS TEXT FOR WHATSAPP (PLAIN STRING)
    const itemsText = items
      .map(
        (i) =>
          `${i.quantity} x ${i.product.name} = Rs ${(
            i.total ?? i.product.price * i.quantity
          ).toFixed(2)}`
      )
      .join("\\n");

    const splitHtml =
      paymentMethod === "split"
        ? `
<div style="margin-top:6px;text-align:left">
  ${cash > 0 ? `<div>Cash: Rs ${cash}</div>` : ""}
  ${online > 0 ? `<div>Online: Rs ${online}</div>` : ""}
  ${credit > 0 ? `<div>Credit: Rs ${credit}</div>` : ""}
</div>
`
        : "";

    const splitText =
      paymentMethod === "split"
        ? `
${cash > 0 ? `Cash: Rs ${cash}\n` : ""}
${online > 0 ? `Online: Rs ${online}\n` : ""}
${credit > 0 ? `Credit: Rs ${credit}\n` : ""}
`
        : "";
        
        console.log("PAYMENT DATA", { cash, online, credit });


    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Bill Preview</title>
  <style>
    body {
      font-family: 'Courier New', monospace;
      width: 58mm;
      margin: auto;
      padding: 10px;
      text-align: center;
    }
    button {
      width: 100%;
      padding: 6px;
      margin-bottom: 6px;
      font-size: 12px;
      cursor: pointer;
    }
    .separator { border-top: 1px dashed #000; margin: 6px 0; }
    /* ✅ HIDE CONTROLS WHEN PRINTING */
  @media print {
    .no-print {
      display: none !important;
    }
  }
  </style>
</head>
<body>




${storeLogo ? `<img src="${storeLogo}" style="width:80px" />` : ""}
<div><b>${storeName}</b></div>
<div>${storeSubName}</div>
<div>${storePhone}</div>

<div class="separator"></div>

<div>${now.toLocaleDateString()} ${now.toLocaleTimeString()}</div>
<div>HB-${transactionId.slice(-4)}</div>

<div class="separator"></div>

${items
  .map(
    (i) => `
    <div style="display:flex;justify-content:space-between">
      <span>${i.quantity}x ${i.product.name}</span>
      <span>Rs ${(i.total ?? i.product.price * i.quantity).toFixed(2)}</span>
    </div>
  `
  )

  .join("")}

<div class="separator"></div>

<div style="display:flex;justify-content:space-between;font-weight:bold">
  <span>Total</span>
  <span>Rs ${amount}</span>
</div>

<div>Payment: ${paymentMethodLabels[paymentMethod]}</div>
${splitHtml}

<div class="separator"></div>

<div class="footer">
  ${
    billInfo
      ? `<ul style="list-style-type: disc; padding-left: 20px; text-align: left; margin: 2px 0; font-weight: bold;">
         ${billInfo
           .split("\n")
           .map((line) => `<li>${line}</li>`)
           .join("")}
       </ul>`
      : ""
  }
  <p>Thank you for shopping with us!</p>
</div>

<div class="footerthing">
  <p>Powered By: <b>Egency Digital</b></p>
  <p>Contact: <b>0325 0525254</b></p>
</div>

<div class="end-of-bill"></div>


<script>
function normalizePhone(phone) {
  return phone.replace(/\D/g, "").replace(/^0/, "92");
}
</script>



<script>
function sendWhatsApp() {
  const phone = "${customerPhone}"
    .replace(/\D/g, "")
    .replace(/^0/, "92");

  const msg = encodeURIComponent(\`${storeName}
${storeSubName}
${storePhone}

------------------------
Bill: HB-${transactionId.slice(-4)}
Date: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}
Customer: ${customerName}

------------------------
ITEMS
${itemsText}

------------------------
Total: Rs ${amount}
Payment: ${paymentMethodLabels[paymentMethod]}
${splitText}
------------------------

Thank you for shopping!
\`);

  window.open("https://wa.me/" + phone + "?text=" + msg, "_blank");
}
</script>

<button class="no-print" onclick="window.print()">🖨 Print Bill</button>
<button class="no-print" onclick="sendWhatsApp()">💬 Send WhatsApp</button>


</body>
</html>
`;

    win.document.write(html);
    win.document.close();
  }, [
    items,
    amount,
    transactionId,
    storeName,
    storeSubName,
    storePhone,
    storeLogo,
    cash,
    online,
    credit,
    paymentMethod,
    customerPhone,
  ]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-md">
        <DialogHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-success/20 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-10 h-10 text-success" />
          </div>
          <DialogTitle>
            {mode === "return" ? "Refund Successful!" : "Payment Successful!"}
          </DialogTitle>

          <DialogDescription className="text-muted-foreground">
            Transaction #{transactionId}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div className="bg-secondary rounded-lg p-3 space-y-2 max-h-40 overflow-auto">
            {items.map((item) => (
              <div
                key={item.product._id}
                className="flex justify-between text-sm"
              >
                <span className="text-muted-foreground">
                  {item.quantity}x {item.product.name}
                </span>
                <span className="text-foreground">
                  Rs{" "}
                  {(item.total ?? item.product.price * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex justify-between text-lg font-bold">
              <span>{mode === "return" ? "Refund Amount" : "Total"}</span>
              <span className="text-primary">Rs {amount.toFixed(2)}</span>
            </div>

            {mode !== "return" && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Payment Method</span>
                <span className="text-foreground">
                  {paymentMethodLabels[paymentMethod]}
                </span>
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              variant="secondary"
              className="flex-1"
              disabled={!paymentLoaded}
              onClick={openBillInNewTab}
            >
              <Printer className="w-4 h-4 mr-2" />
              {paymentLoaded ? "Print Bill" : "Loading..."}
            </Button>
          </div>

          <Button variant="default" className="w-full" onClick={onClose}>
            {mode === "return" ? "New Return" : "New Sale"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
