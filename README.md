# Taha Traders POS

A modern, full-featured Point of Sale (POS) system built for retail stores. This application provides comprehensive retail management capabilities including sales processing, inventory management, financial analytics, and customer relationship management.

## 🚀 Features

### Core POS Functionality
- **Product Catalog**: Organize products by categories with SKU tracking and stock management
- **Shopping Cart**: Intuitive cart management with quantity adjustments and custom pricing
- **Multiple Payment Methods**: Support for cash, online payments, credit, and split payments
- **Barcode Scanning**: Integrated QR code and barcode scanning for quick product lookup
- **Receipt Printing**: Automated bill generation and printing functionality
- **Sales Returns**: Complete return sale processing with inventory adjustments

### User Management & Security
- **Role-Based Access Control**: Different permission levels (Admin, Staff, etc.)
- **PIN Authentication**: Secure PIN-based access for sensitive operations
- **User Authentication**: Login system with session management

### Financial Management
- **Sales Analytics**: Comprehensive sales reporting and trend analysis
- **Expense Tracking**: Record and categorize business expenses
- **Financial Reports**: Visual dashboards with charts and metrics
- **Profit & Loss Analysis**: Detailed financial performance insights

### Administrative Features
- **Store Information Management**: Configure store details and settings
- **Customer Database**: Maintain customer records and purchase history
- **Category Management**: Create and manage product categories
- **Unit Management**: Define measurement units for products

## 🛠️ Tech Stack

- **Frontend**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS with Shadcn/ui components
- **Routing**: React Router DOM
- **State Management**: React Context API
- **Data Fetching**: TanStack React Query
- **Forms**: React Hook Form with Zod validation
- **Charts**: Recharts
- **Icons**: Lucide React
- **Barcode Scanning**: HTML5 QR Code
- **HTTP Client**: Axios
- **Date Handling**: date-fns

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or bun package manager

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd tahatraderspos
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   bun install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   # or
   bun run dev
   ```

4. **Build for production**
   ```bash
   npm run build
   # or
   bun run build
   ```

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── pos/            # POS-specific components
│   ├── financial/      # Financial management components
│   └── ui/             # Shadcn/ui components
├── contexts/           # React context providers
├── data/               # Static data and mock data
├── hooks/              # Custom React hooks
├── lib/                # Utility functions
├── pages/              # Page components and routes
├── types/              # TypeScript type definitions
└── utils/              # Helper utilities
```

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run build:dev` - Build for development
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build

## 🎯 Key Components

### POS Interface (`/`)
- Product grid with category filtering
- Real-time cart management
- Barcode scanner integration
- Customer selection
- Payment processing

### Admin Panel (`/admin`)
- User management
- Store configuration
- System settings

### Financial Analytics (`/sales`)
- Sales reports and charts
- Expense analysis
- Profit/loss tracking

### Customer Management (`/customers`)
- Customer database
- Purchase history
- Contact information

## 🔐 Authentication & Security

The application implements a multi-layer security approach:

1. **User Authentication**: Login with username/password
2. **Role-Based Access**: Different permissions for different user types
3. **PIN Protection**: Additional PIN verification for financial operations
4. **Session Management**: Secure session handling with automatic logout

## 📊 Data Management

- **Local Storage**: Client-side data persistence for offline functionality
- **API Integration**: Ready for backend API integration with Axios
- **Type Safety**: Full TypeScript coverage for data models
- **Validation**: Zod schemas for form validation

## 🎨 UI/UX Features

- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Dark/Light Theme**: Theme switching capability
- **Modern UI**: Clean, intuitive interface with Shadcn/ui components
- **Toast Notifications**: User feedback with Sonner toasts
- **Loading States**: Proper loading indicators and error handling

## 🔄 Workflow

1. **Login**: User authenticates with credentials
2. **PIN Verification**: Additional security for financial operations
3. **Product Selection**: Browse and add products to cart
4. **Checkout**: Process payment and generate receipt
5. **Analytics**: View sales data and financial reports

## 📈 Future Enhancements

- Backend API integration
- Real-time inventory sync
- Multi-store support
- Advanced reporting features
- Mobile app companion
- Integration with accounting software

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## 📄 License

This project is private and proprietary to Taha Traders.

## 🆘 Support

For support or questions, please contact the development team.
