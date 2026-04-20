# Taha Traders POS — Frontend

A modern, full-featured **Point of Sale system** built for retail stores. Handles everything from sales processing and inventory management to financial analytics and customer relationship management — all in one dashboard.

🔗 **Backend Repo:** [tahatradersbackend](https://github.com/ft-umer/tahatradersbackend)

---

## Features

### Core POS
- **Product Catalog** — Organize products by category with SKU tracking and stock management
- **Shopping Cart** — Real-time cart management with quantity adjustments and custom pricing
- **Multiple Payment Methods** — Cash, online, credit, and split payment support
- **Barcode Scanning** — Integrated QR code and barcode scanning for instant product lookup
- **Receipt Printing** — Automated bill generation and printing
- **Sales Returns** — Full return processing with automatic inventory adjustment

### Financial Management
- **Sales Analytics** — Comprehensive sales reports with trend analysis and charts
- **Expense Tracking** — Record and categorize business expenses
- **Profit & Loss Analysis** — Detailed financial performance dashboards

### User Management & Security
- **Role-Based Access Control** — Admin and Staff permission levels
- **PIN Authentication** — Secure PIN verification for sensitive financial operations
- **Session Management** — Secure login with automatic logout

### Admin Panel
- **Customer Database** — Customer records with full purchase history
- **Category & Unit Management** — Flexible product organization
- **Store Configuration** — Manage store details and system settings

---

## Tech Stack

- **Framework:** React 18 with TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS + shadcn/ui
- **Routing:** React Router DOM
- **State Management:** React Context API + TanStack React Query
- **Forms:** React Hook Form + Zod validation
- **Charts:** Recharts
- **Barcode Scanning:** HTML5 QR Code
- **HTTP Client:** Axios

---

## Getting Started

### Prerequisites
- Node.js v18+
- npm or bun

### Installation

```bash
# Clone the repo
git clone https://github.com/ft-umer/tahatraders.git
cd tahatraders

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Project Structure

```
src/
├── components/
│   ├── pos/          # POS interface components (cart, product grid, scanner)
│   ├── financial/    # Financial charts and analytics
│   └── ui/           # shadcn/ui base components
├── contexts/         # Auth, cart, and app-wide state
├── hooks/            # Custom React hooks
├── pages/            # Route-level page components
│   ├── /             # Main POS interface
│   ├── /admin        # Admin panel
│   ├── /sales        # Financial analytics
│   └── /customers    # Customer management
├── types/            # TypeScript type definitions
└── utils/            # Helper functions and validators
```

---

## Key Pages

| Route | Description |
|-------|-------------|
| `/` | Main POS interface — product grid, cart, barcode scanner, payment |
| `/admin` | User management, store settings, category management |
| `/sales` | Sales reports, expense tracking, profit/loss analysis |
| `/customers` | Customer database and purchase history |

---

---

## Related

- ⚙️ Backend (Node.js/Express/MongoDB): [tahatradersbackend](https://github.com/ft-umer/tahatradersbackend)

---

## Author

**Syed Umer Mujahid Hassni**  
[LinkedIn](https://www.linkedin.com/in/syedumer-dev) · [Portfolio](https://umermujahidhassniportfolio.vercel.app/)
