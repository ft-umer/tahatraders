import { CartItem, PaymentMethod } from "@/types/pos";
import { toast } from "sonner";

const paymentMethodLabels: Record<PaymentMethod, string> = {
    cash: "Cash",
    online: "Online",
    split: "Split",
    credit: "Credit",
};

interface PrintBillParams {
    items: CartItem[];
    transactionId: string;
    transactionTotal: number;
    paymentMethod: PaymentMethod;
    cash?: number;
    online?: number;
    credit?: number;
    storeName: string;
    storeSubName: string;
    storePhone: string;
    storeLogo?: string | null;
    billInfo?: string;
    customerName: string;
    customerPhone: string;
    date?: Date;
    time?: Date;
}

export function printBill({
    items,
    transactionId,
    transactionTotal,
    paymentMethod,
    cash = 0,
    online = 0,
    credit = 0,
    storeName,
    storeSubName,
    storePhone,
    storeLogo,
    billInfo,
    customerName,
    customerPhone,
    date,
    time,
}: PrintBillParams) {
    const win = window.open("", "_blank");
    if (!win) {
        toast.error("Popup blocked");
        return;
    }

    const billDate = date ? new Date(date) : new Date();
    const billTime = time ? new Date(time) : billDate;

    const formattedDate = billDate.toLocaleDateString();
    const formattedTime = billTime.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });


    const itemsText = items
        .map(
            (i) =>
                `${i.quantity} x ${i.product.name} = Rs ${(
                    i.customTotal ?? i.product.price * i.quantity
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
</div>`
            : "";

    const splitText =
        paymentMethod === "split"
            ? `
${cash > 0 ? `Cash: Rs ${cash}\n` : ""}
${online > 0 ? `Online: Rs ${online}\n` : ""}
${credit > 0 ? `Credit: Rs ${credit}\n` : ""}`
            : "";

    const html = `
<!DOCTYPE html>
<html>
<head>
<title>Bill</title>
<style>
body {
  font-family: 'Courier New', monospace;
  width: 58mm;
  margin: auto;
  padding: 10px;
  text-align: center;
}
.separator { border-top: 1px dashed #000; margin: 6px 0; }
@media print { .no-print { display: none; } }
</style>
</head>
<body>

${storeLogo ? `<img src="${storeLogo}" style="width:80px" />` : ""}
<div><b>${storeName}</b></div>
<div>${storeSubName}</div>
<div>${storePhone}</div>

<div class="separator"></div>

<div>${formattedDate} ${formattedTime}</div>
<div>TT-${transactionId.slice(-4)}</div>

<div class="separator"></div>

${items
            .map(
                (i) => `
<div style="display:flex;justify-content:space-between">
  <span>${i.quantity}x ${i.product.name}</span>
  <span>Rs ${(i.customTotal ?? i.product.price * i.quantity).toFixed(2)}</span>
</div>`
            )
            .join("")}

<div class="separator"></div>

<div style="display:flex;justify-content:space-between;font-weight:bold">
  <span>Total</span>
  <span>Rs ${transactionTotal}</span>
</div>

<div>Payment: ${paymentMethodLabels[paymentMethod]}</div>
${splitHtml}

<div class="separator"></div>

${billInfo
            ? `<ul style="text-align:left;font-weight:bold">
        ${billInfo.split("\n").map((l) => `<li>${l}</li>`).join("")}
       </ul>`
            : ""
        }

<p>Thank you for shopping!</p>

<script>
function sendWhatsApp() {
  const phone = "${customerPhone}".replace(/\\D/g,"").replace(/^0/,"92");
  const msg = encodeURIComponent(\`${storeName}
${storeSubName}
${storePhone}

Bill: TT-${transactionId.slice(-4)}
Customer: ${customerName}

ITEMS
${itemsText}

Total: Rs ${transactionTotal}
Payment: ${paymentMethodLabels[paymentMethod]}
${splitText}
\`);
  window.open("https://wa.me/" + phone + "?text=" + msg);
}
</script>

<button class="no-print" onclick="window.print()">🖨 Print</button>
<button class="no-print" onclick="sendWhatsApp()">💬 WhatsApp</button>

</body>
</html>
`;

    win.document.write(html);
    win.document.close();
}
