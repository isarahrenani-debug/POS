# DGLand POS System - Component Hierarchy

## **COMPLETE COMPONENT ARCHITECTURE**

### **Level 0: Application Root**

```
App.tsx (Default Export)
├── State: currentPage (string)
├── Methods: renderPage(), setCurrentPage()
└── Renders:
    ├── Sidebar (Desktop Navigation)
    ├── Header (Top Bar)
    └── Main Content Area (Dynamic Page Rendering)
```

---

## **Level 1: Layout Components**

### **1.1 Sidebar.tsx** (Desktop - Fixed Left, Always Visible ≥768px)
```
Sidebar
├── Props:
│   ├── currentPage: string
│   └── onNavigate: (page: string) => void
│
├── Children:
│   ├── Logo Section
│   │   ├── <img> (Figma import: logo)
│   │   ├── Text: "DGLand"
│   │   └── Text: "Electronics Store"
│   │
│   ├── Navigation Menu (11 items)
│   │   ├── Dashboard (button)
│   │   ├── POS / New Sale (button)
│   │   ├── Products (button)
│   │   ├── Inventory (button)
│   │   ├── Storage Locations (button)
│   │   ├── Purchase (button)
│   │   ├── Repairs & Warranties (button)
│   │   ├── Customers (button)
│   │   ├── Reports & Analytics (button)
│   │   ├── HR (button)
│   │   └── Settings (button)
│   │       └── Each button contains:
│   │           ├── Icon (from lucide-react)
│   │           └── Label text
│   │
│   └── Store Info Section
│       ├── Text: "Current Store"
│       ├── Text: "Main Branch - Downtown"
│       └── Text: "Open: 9:00 AM - 9:00 PM"
│
└── Styling:
    ├── Active state: bg-[#be123c], Cardinal red shadow
    └── Hover state: bg-white, subtle shadow
```

---

### **1.2 Header.tsx** (Top Bar - Responsive)
```
Header
├── Props:
│   ├── currentPage: string
│   └── onNavigate: (page: string) => void
│
├── State:
│   ├── notifications: Array<{ id, message, type }>
│   ├── language: 'en' | 'fa'
│   └── currentDateTime: Date (updates every 60s)
│
├── Left Section:
│   ├── MobileSidebar (Mobile only <768px)
│   │   └── Props: currentPage, onNavigate
│   │
│   └── Welcome Message (Desktop ≥768px)
│       ├── Text: "Welcome Ali!"
│       └── Text: Date/Time (formatted)
│
└── Right Section (Action Buttons):
    ├── Search Button
    │   └── Icon: <Search />
    │
    ├── Language Selector (DropdownMenu)
    │   ├── DropdownMenuTrigger
    │   │   ├── Icon: <Globe />
    │   │   └── Text: "EN"
    │   └── DropdownMenuContent
    │       ├── DropdownMenuItem: "English"
    │       └── DropdownMenuItem: "فارسی (Farsi)"
    │
    ├── Theme Toggle Button
    │   └── Icon: <Moon />
    │
    ├── Calendar Button
    │   └── Icon: <Calendar />
    │
    ├── Notifications (DropdownMenu)
    │   ├── DropdownMenuTrigger
    │   │   ├── Icon: <Bell />
    │   │   └── Notification Badge (red dot)
    │   └── DropdownMenuContent
    │       ├── DropdownMenuLabel: "Notifications"
    │       └── DropdownMenuItem × N (notifications.map)
    │
    └── User Profile (DropdownMenu)
        ├── DropdownMenuTrigger
        │   ├── <img> (User avatar - Figma import)
        │   └── Online Status Indicator (green dot)
        └── DropdownMenuContent
            ├── DropdownMenuLabel: "My Account"
            ├── DropdownMenuItem: "Edit Profile"
            │   ├── Icon: <User />
            │   └── onClick → onNavigate('settings')
            └── DropdownMenuItem: "Log Out"
                ├── Icon: <LogOut />
                └── className: text-red-600
```

---

### **1.3 MobileSidebar.tsx** (Mobile Drawer <768px)
```
MobileSidebar
├── Props:
│   ├── currentPage: string
│   └── onNavigate: (page: string) => void
│
├── State:
│   └── open: boolean
│
└── Children:
    ├── Trigger Button (Hamburger Menu)
    └── Sheet (Drawer Component)
        ├── SheetContent
        │   ├── Logo Section (same as Sidebar)
        │   ├── Navigation Menu (same 11 items)
        │   └── Store Info Section (same as Sidebar)
        └── SheetOverlay
```

---

## **Level 2: Page Components** (11 Main Pages)

### **2.1 Dashboard.tsx** - Analytics Overview
```
Dashboard
├── State:
│   ├── salesTimeRange: string ('Last 7 Days')
│   ├── purchaseTimeRange: string ('This Month')
│   └── activityTimeRange: string ('Today')
│
├── Data (Constants):
│   ├── kpiData (4 items)
│   ├── salesOverviewData (7 days)
│   ├── purchaseAnalyticsData (5 products)
│   ├── paymentMethodData (3 methods)
│   ├── topProductsList (5 items)
│   ├── lowStockList (3 items)
│   └── recentActivityList (5 items)
│
├── Row 1: KPI Cards Grid (4 columns)
│   ├── KPICard - Today's Sales
│   │   ├── Icon: <DollarSign />
│   │   ├── Value: "$15,600"
│   │   ├── Change: +12.5%
│   │   ├── Trend Icon: <TrendingUp /> (Persian Green)
│   │   └── Color: Cardinal (#BE123C)
│   │
│   ├── KPICard - Monthly Revenue
│   │   ├── Icon: <TrendingUp />
│   │   ├── Value: "$124,850"
│   │   ├── Change: +8.2%
│   │   └── Color: Persian Green (#00A69E)
│   │
│   ├── KPICard - Items Sold
│   │   ├── Icon: <ShoppingCart />
│   │   ├── Value: "342"
│   │   ├── Change: -3.1%
│   │   ├── Trend Icon: <TrendingDown /> (red)
│   │   └── Color: Navy (#244170)
│   │
│   └── KPICard - Low Stock Alerts
│       ├── Icon: <CircleAlert />
│       ├── Value: "3"
│       ├── Change: +15.3%
│       └── Color: Coral (#FF6467)
│
├── Row 2: Charts Grid (2 columns)
│   ├── Sales Overview Chart (Left)
│   │   ├── Header:
│   │   │   ├── Title: "Sales Overview"
│   │   │   ├── Subtitle: "Performance metrics"
│   │   │   ├── Legend:
│   │   │   │   ├── Orders (Navy dot)
│   │   │   │   └── Profit (Teal dot)
│   │   │   └── Dropdown: Time Range Selector
│   │   │       ├── <select> (salesTimeRange)
│   │   │       └── Icon: <ChevronDown />
│   │   │
│   │   └── LineChart (Recharts)
│   │       ├── ResponsiveContainer
│   │       ├── CartesianGrid
│   │       ├── XAxis (date)
│   │       ├── YAxis (values)
│   │       ├── Tooltip
│   │       ├── Line - Orders (Navy #244170, strokeWidth: 3)
│   │       └── Line - Profit (Teal #00A69E, strokeWidth: 3)
│   │
│   └── Purchase Analytics Chart (Right)
│       ├── Header:
│       │   ├── Title: "Purchase Analytics"
│       │   ├── Subtitle: "Comparison metrics"
│       │   ├── Legend:
│       │   │   ├── Sold (Teal dot)
│       │   │   └── Purchased (Orange dot)
│       │   └── Dropdown: Time Range Selector
│       │
│       └── BarChart (Recharts)
│           ├── ResponsiveContainer
│           ├── CartesianGrid
│           ├── XAxis (product names)
│           ├── YAxis (quantities)
│           ├── Tooltip
│           ├── Bar - Sold (Teal #00A69E, radius: 8)
│           └── Bar - Purchased (Orange #F08A23, radius: 8)
│
├── Row 3: Widgets Grid (3 columns)
│   ├── Payment Methods Widget (Left)
│   │   ├── Header:
│   │   │   ├── Title: "Payment Methods"
│   │   │   ├── Subtitle: "Transaction breakdown"
│   │   │   └── Dropdown: "This Week"
│   │   │
│   │   └── PieChart (Recharts)
│   │       ├── ResponsiveContainer
│   │       ├── Pie (with custom labels)
│   │       │   ├── Credit Card: 65% (Teal)
│   │       │   ├── Cash: 20% (Cardinal Red)
│   │       │   └── Digital Wallet: 15% (Navy)
│   │       └── Custom Label Renderer
│   │           ├── Line from pie to label
│   │           ├── Percentage value
│   │           └── Method name
│   │
│   ├── Top Products Widget (Center)
│   │   ├── Header:
│   │   │   ├── Icon: <Tag /> (Cardinal)
│   │   │   ├── Title: "Top Products"
│   │   │   └── Subtitle: "By order count"
│   │   │
│   │   └── Product List (Table)
│   │       ├── Table Headers: Product, Code, Orders
│   │       └── TableRow × 5
│   │           ├── Product Name
│   │           ├── Product Code (gray)
│   │           └── Order Count (Persian Green badge)
│   │
│   └── Low Stock Alerts Widget (Right)
│       ├── Header:
│       │   ├── Icon: <CircleAlert /> (Coral #FF6467)
│       │   ├── Title: "Low Stock Alerts"
│       │   ├── Subtitle: "Reorder soon"
│       │   └── Link: "View All"
│       │
│       └── Alert List
│           └── Alert Item × 3
│               ├── Icon: <Box /> (Coral background)
│               ├── Product Name
│               ├── SKU (gray)
│               └── Stock Count (Coral badge)
│
└── Row 4: Recent Activity Widget (Full Width)
    ├── Header:
    │   ├── Icon: <Clock /> (Navy)
    │   ├── Title: "Recent Activity"
    │   ├── Subtitle: "Latest store events"
    │   └── Dropdown: Time Filter (activityTimeRange)
    │
    └── Activity List
        └── Activity Item × 5
            ├── Icon Badge (type-specific):
            │   ├── 'sale' → <ShoppingCart /> (Teal)
            │   ├── 'repair' → <Wrench /> (Navy)
            │   ├── 'stock' → <CircleAlert /> (Coral)
            │   └── 'price' → <Tag /> (Cardinal)
            ├── Activity Description
            ├── Time Stamp (gray)
            └── User Name (gray)
```

#### **Dashboard Sub-Component:**
```
KPICard (Internal Component)
├── Props:
│   ├── title: string
│   ├── value: string
│   ├── change: number
│   ├── icon: React.ElementType
│   └── color: string (Tailwind class)
│
└── Structure:
    ├── Card Container (white, rounded-[12px])
    ├── Top Section:
    │   ├── Icon Container (colored background)
    │   │   └── Icon (white)
    │   └── Text Container:
    │       ├── Title (gray-500)
    │       └── Value (2xl, gray-900)
    │
    └── Bottom Section (Trend):
        ├── TrendingUp/Down Icon (conditional)
        ├── Change Percentage (colored)
        └── Label: "vs last period"
```

---

### **2.2 POSPage.tsx** - Point of Sale Interface
```
POSPage
├── State:
│   ├── selectedCategory: string ('All')
│   ├── searchQuery: string
│   ├── cart: CartItem[]
│   ├── showCheckout: boolean
│   ├── selectedItemId: string | null
│   └── keypadMode: 'quantity' | 'tax' | 'discount' | 'coupon'
│
├── Methods:
│   ├── addToCart(product)
│   ├── removeFromCart(productId)
│   ├── clearCart()
│   ├── updateSelectedItem(updates)
│   ├── handleQuantityChange(delta)
│   ├── handleCheckout()
│   └── completeCheckout(paymentMethod)
│
├── Computed Values:
│   ├── filteredProducts (by category & search)
│   ├── subtotal (cart total before tax)
│   ├── tax (2% of subtotal)
│   └── total (subtotal + tax)
│
├── LEFT PANEL: Product Selection
│   ├── Search Bar
│   │   ├── Icon: <Search />
│   │   └── Input (searchQuery)
│   │
│   ├── Scan Barcode Button
│   │   └── Icon: <ScanBarcode />
│   │
│   ├── Category Tabs (Horizontal Scroll)
│   │   └── Button × 7 (categories)
│   │       ├── All
│   │       ├── Smartphones
│   │       ├── Laptops
│   │       ├── Accessories
│   │       ├── Gaming
│   │       ├── TVs
│   │       └── Tablets
│   │
│   └── Product Grid (3 columns, scrollable)
│       └── ProductCard × N (filteredProducts.map)
│           ├── Image (aspect-square)
│           ├── Product Name
│           ├── SKU (gray)
│           ├── Price (Cardinal red, large)
│           └── Stock Badge (Teal, "X left")
│
└── RIGHT PANEL: Cart & Checkout
    ├── Header Section:
    │   ├── Order Number: "#ORD-2024-001"
    │   └── Clear Cart Button
    │       └── Icon: <Trash2 /> (red)
    │
    ├── Cart Items List (Scrollable)
    │   └── CartItem × N (cart.map)
    │       ├── Product Image (thumbnail)
    │       ├── Product Info:
    │       │   ├── Name
    │       │   ├── SKU
    │       │   └── Size Selector (if variants)
    │       ├── Quantity × Price
    │       ├── Discount Badge (if > 0%)
    │       ├── Line Total
    │       └── Remove Button
    │           └── Icon: <X />
    │
    ├── Control Keypad Section:
    │   ├── Mode Selector (4 buttons):
    │   │   ├── Quantity Button
    │   │   │   └── Icon: <Layers />
    │   │   ├── Tax Button
    │   │   │   └── Icon: <FileText />
    │   │   ├── Discount Button
    │   │   │   └── Icon: <Ticket />
    │   │   └── Coupon Button
    │   │       └── Icon: <Percent />
    │   │
    │   ├── Current Value Display (Large)
    │   └── Increment/Decrement Buttons:
    │       ├── Decrease Button
    │       │   └── Icon: <Minus />
    │       └── Increase Button
    │           └── Icon: <Plus />
    │
    ├── Summary Section:
    │   ├── Subtotal Row
    │   ├── Tax Row (2%)
    │   └── Total Row (large, bold)
    │
    ├── Checkout Button (Cardinal red, full width)
    │   └── Text: "Checkout • $X,XXX.XX"
    │
    └── Checkout Modal (Conditional: showCheckout)
        ├── Payment Method Selector:
        │   ├── Cash Button
        │   │   └── Icon: <Wallet />
        │   ├── Credit Card Button
        │   │   └── Icon: <CreditCard />
        │   └── Digital Wallet Button
        │       └── Icon: <DollarSign />
        │
        ├── Receipt Options:
        │   ├── Print Receipt Button
        │   │   └── Icon: <Printer />
        │   └── Email Receipt Button
        │       └── Icon: <Mail />
        │
        └── Complete Sale Button (Persian Green)
```

#### **POSPage Data Types:**
```typescript
CartItem {
  productId: string
  productName: string
  sku: string
  image: string
  price: number
  quantity: number
  discount: number
  size?: string
}
```

---

### **2.3 ProductsPage.tsx** - Product Catalog Management
```
ProductsPage
├── State:
│   ├── viewMode: 'grid' | 'list'
│   └── searchQuery: string
│
├── Header Section:
│   ├── Title: "Product Catalog"
│   ├── Subtitle: "Manage item definitions..."
│   ├── Filters Button
│   │   ├── Icon: <Filter />
│   │   └── ui/Button (variant: outline)
│   └── New Product Button
│       ├── Icon: <Plus />
│       └── ui/Button (variant: primary)
│
├── Toolbar Section:
│   ├── Search Input
│   │   ├── Icon: <Search />
│   │   └── Input (searchQuery)
│   │
│   └── View Mode Toggle:
│       ├── Grid Button
│       └── List Button
│
└── Product Display (Conditional on viewMode):
    ├── IF viewMode === 'list':
    │   └── Table (ui/table)
    │       ├── TableHeader:
    │       │   ├── Product
    │       │   ├── SKU
    │       │   ├── Category
    │       │   ├── Price
    │       │   ├── Stock
    │       │   └── Actions
    │       └── TableBody:
    │           └── TableRow × N (products.map)
    │               ├── TableCell: Image + Name
    │               ├── TableCell: SKU
    │               ├── TableCell: Category Badge
    │               ├── TableCell: Price
    │               ├── TableCell: Stock Count
    │               └── TableCell: Actions Menu
    │                   └── DropdownMenu
    │                       ├── DropdownMenuTrigger
    │                       │   └── Icon: <MoreHorizontal />
    │                       └── DropdownMenuContent
    │                           ├── Edit
    │                           ├── Duplicate
    │                           └── Delete
    │
    └── IF viewMode === 'grid':
        └── Grid (3-4 columns)
            └── ProductCard × N
                ├── Image
                ├── Category Badge
                ├── Product Name
                ├── SKU
                ├── Price
                ├── Stock Badge
                └── Quick Actions
```

---

### **2.4 InventoryPage.tsx** - Stock Control
```
InventoryPage
├── State:
│   ├── searchQuery: string
│   └── filterStatus: 'All' | 'In Stock' | 'Low Stock' | 'Out of Stock'
│
├── Header Section:
│   ├── Title: "Inventory Control"
│   ├── Subtitle: "Monitor stock levels..."
│   ├── Audit Log Button
│   │   ├── Icon: <History />
│   │   └── ui/Button (variant: outline)
│   └── Stock Adjustment Button
│       ├── Icon: <ArrowUpDown />
│       └── ui/Button (variant: primary)
│
├── Stats Summary (4 cards):
│   ├── Total Items Card
│   │   ├── Label: "TOTAL ITEMS"
│   │   └── Value: (sum of all stock)
│   │
│   ├── Stock Value Card
│   │   ├── Label: "STOCK VALUE"
│   │   └── Value: (cost × stock)
│   │
│   ├── Low Stock Alerts Card
│   │   ├── Label: "LOW STOCK ALERTS"
│   │   ├── Value: (count of low stock items)
│   │   └── Border: Left border Orange (#F08A23)
│   │
│   └── Incoming Orders Card
│       ├── Label: "INCOMING ORDERS"
│       └── Value: 3
│
├── Filters Section:
│   ├── Search Input
│   │   └── Icon: <Search />
│   │
│   └── Status Filter Buttons:
│       ├── All
│       ├── In Stock
│       ├── Low Stock
│       └── Out of Stock
│
└── Inventory Table (ui/table):
    ├── TableHeader:
    │   ├── Image
    │   ├── Product
    │   ├── SKU
    │   ├── Category
    │   ├── Current Stock
    │   ├── Reorder Point
    │   ├── Status
    │   └── Actions
    │
    └── TableBody:
        └── TableRow × N (filteredProducts.map)
            ├── Product Image
            ├── Product Name
            ├── SKU
            ├── Category Badge (ui/badge)
            ├── Stock Count
            ├── Reorder Threshold
            ├── Status Badge:
            │   ├── IF stock === 0: "Out of Stock" (Red)
            │   ├── IF stock ≤ threshold: "Low Stock" (Orange)
            │   └── ELSE: "In Stock" (Teal)
            └── Actions Button
                └── Icon: <Pencil />
```

---

### **2.5 StoragePage.tsx** - Warehouse Locations
```
StoragePage
├── Header Section
├── Location Cards
└── Stock Allocation Table
```

---

### **2.6 PurchaseOrdersPage.tsx** - Supplier Orders
```
PurchaseOrdersPage
├── State:
│   └── selectedStatus: 'All' | 'Pending' | 'Ordered' | 'Shipped' | 'Received'
│
├── Header Section:
│   ├── Title: "Purchase Orders"
│   ├── Subtitle: "Manage supplier orders..."
│   └── Create PO Button
│       └── Icon: <Plus />
│
├── Summary Cards (4 columns):
│   ├── Total Orders Card
│   ├── Pending Card (Orange border)
│   ├── In Transit Card
│   └── Total Value Card
│
└── Purchase Orders Table:
    ├── TableHeader:
    │   ├── PO Number
    │   ├── Supplier
    │   ├── Order Date
    │   ├── Expected Date
    │   ├── Status
    │   ├── Items
    │   ├── Total
    │   └── Actions
    │
    └── TableBody:
        └── TableRow × N (purchaseOrders.map)
            ├── PO Number (bold)
            ├── Supplier Name
            ├── Order Date
            ├── Expected Date
            ├── Status Badge:
            │   ├── Pending (Orange)
            │   ├── Ordered (Navy)
            │   ├── Shipped (Teal)
            │   └── Received (Green)
            ├── Item Count
            ├── Total Amount
            └── Actions Dropdown
```

---

### **2.7 RepairsPage.tsx** - Device Repair Workflow
```
RepairsPage
├── State:
│   └── filterStatus: 'All' | 'Received' | 'In Repair' | 'Ready' | 'Completed'
│
├── Header Section:
│   ├── Title: "Repairs & Warranties"
│   ├── Subtitle: "Track device repairs..."
│   └── New Repair Button
│       └── Icon: <Wrench />
│
├── Summary Cards (4 columns):
│   ├── Active Repairs Card
│   ├── Ready for Pickup Card (Teal border)
│   ├── Completed Today Card
│   └── Revenue This Month Card
│
└── Repairs Table:
    ├── TableHeader:
    │   ├── Repair ID
    │   ├── Device Type
    │   ├── Customer
    │   ├── Issue
    │   ├── Status
    │   ├── Technician
    │   ├── Est. Completion
    │   ├── Cost
    │   └── Actions
    │
    └── TableBody:
        └── TableRow × N (repairs.map)
            ├── Repair ID (e.g., "R001")
            ├── Device Type + Icon: <Wrench />
            ├── Customer Name
            ├── Issue Description
            ├── Status Badge:
            │   ├── Received (Gray)
            │   ├── In Repair (Orange)
            │   ├── Ready (Teal)
            │   └── Completed (Green)
            ├── Technician Name
            ├── Completion Date
            ├── Cost Amount
            └── Actions Dropdown
```

---

### **2.8 CustomersPage.tsx** - CRM
```
CustomersPage
├── State:
│   └── searchQuery: string
│
├── Header Section:
│   ├── Title: "Customer Management"
│   ├── Subtitle: "Track customer relationships..."
│   └── Add Customer Button
│       └── Icon: <Users />
│
├── Summary Cards (4 columns):
│   ├── Total Customers Card
│   ├── Active This Month Card
│   ├── VIP Customers Card (Cardinal border)
│   └── Warranty Claims Card
│
└── Customers Table:
    ├── TableHeader:
    │   ├── Customer
    │   ├── Contact
    │   ├── Total Purchases
    │   ├── Last Purchase
    │   ├── Warranty Items
    │   └── Actions
    │
    └── TableBody:
        └── TableRow × N (customers.map)
            ├── Customer Name + Icon: <User />
            ├── Email + Phone
            ├── Total Purchase Amount
            ├── Last Purchase Date
            ├── Warranty Item Count (Badge)
            └── Actions Dropdown
                ├── View Profile
                ├── Purchase History
                └── Send Email
```

---

### **2.9 ReportsPage.tsx** - Business Analytics
```
ReportsPage
├── Header Section
├── Date Range Selector
├── Report Type Tabs:
│   ├── Sales Reports
│   ├── Inventory Reports
│   ├── Financial Reports
│   └── Customer Reports
│
├── Filters & Export:
│   ├── Filter Options
│   └── Export Button (PDF/Excel)
│       └── Icon: <Download />
│
└── Dynamic Report Content (Based on Tab):
    ├── Charts (Recharts)
    ├── Summary Tables
    └── Trend Visualizations
```

---

### **2.10 StaffPage.tsx** - HR Management
```
StaffPage
├── Header Section:
│   ├── Title: "Staff Management"
│   └── Add Staff Button
│       └── Icon: <Users />
│
├── Summary Cards:
│   ├── Total Staff
│   ├── On Duty Today
│   └── Departments
│
└── Staff Table:
    ├── TableHeader:
    │   ├── Employee
    │   ├── Role
    │   ├── Department
    │   ├── Status
    │   ├── Permissions
    │   └── Actions
    │
    └── TableBody:
        └── TableRow × N (staff.map)
            ├── Name + Avatar
            ├── Role Badge
            ├── Department
            ├── Status (Active/Inactive)
            ├── Permission Level
            └── Actions Dropdown
```

---

### **2.11 SettingsPage.tsx** - System Configuration
```
SettingsPage
├── Header Section
│
├── Settings Navigation Tabs:
│   ├── Store Details
│   ├── Tax & Currency
│   ├── Receipt Templates
│   ├── Payment Methods
│   ├── Integrations
│   └── User Preferences
│
└── Settings Content (Tab-based):
    ├── Store Details Tab:
    │   ├── Input: Store Name
    │   ├── Input: Address
    │   ├── Input: Phone
    │   ├── Input: Email
    │   └── Save Button
    │
    ├── Tax & Currency Tab:
    │   ├── Input: Tax Rate (%)
    │   ├── Select: Currency
    │   └── Save Button
    │
    ├── Receipt Templates Tab:
    │   ├── Textarea: Header Text
    │   ├── Textarea: Footer Text
    │   └── Preview Button
    │
    └── ... (Other Tabs)
```

---

## **Level 3: UI Component Library** (38 Radix-based Components)

### **From /src/app/components/ui/**

```
ui/
├── accordion.tsx              (Radix Accordion)
├── alert-dialog.tsx           (Radix AlertDialog)
├── alert.tsx                  (Alert Component)
├── aspect-ratio.tsx           (Radix AspectRatio)
├── avatar.tsx                 (Radix Avatar)
├── badge.tsx                  (Status/Label Badge)
├── breadcrumb.tsx             (Navigation Breadcrumbs)
├── button.tsx                 (Primary UI Button)
├── calendar.tsx               (Date Picker)
├── card.tsx                   (Container Card)
├── carousel.tsx               (Image Carousel)
├── chart.tsx                  (Chart Wrapper - Recharts)
├── checkbox.tsx               (Radix Checkbox)
├── collapsible.tsx            (Radix Collapsible)
├── command.tsx                (Command Palette)
├── context-menu.tsx           (Radix ContextMenu)
├── dialog.tsx                 (Radix Dialog/Modal)
├── drawer.tsx                 (Radix Drawer - Vaul)
├── dropdown-menu.tsx          (Radix DropdownMenu) ⭐ HEAVILY USED
├── form.tsx                   (React Hook Form Wrapper)
├── hover-card.tsx             (Radix HoverCard)
├── input-otp.tsx              (OTP Input)
├── input.tsx                  (Text Input) ⭐ HEAVILY USED
├── label.tsx                  (Radix Label)
├── menubar.tsx                (Radix Menubar)
├── navigation-menu.tsx        (Radix NavigationMenu)
├── pagination.tsx             (Table Pagination)
├── popover.tsx                (Radix Popover)
├── progress.tsx               (Radix Progress Bar)
├── radio-group.tsx            (Radix RadioGroup)
├── resizable.tsx              (Resizable Panels)
├── scroll-area.tsx            (Radix ScrollArea)
├── select.tsx                 (Radix Select)
├── separator.tsx              (Radix Separator)
├── sheet.tsx                  (Radix Sheet - Drawer) ⭐ USED IN MOBILE SIDEBAR
├── sidebar.tsx                (Sidebar Layout Helper)
├── skeleton.tsx               (Loading Skeleton)
├── slider.tsx                 (Radix Slider)
├── sonner.tsx                 (Toast Notifications - Sonner)
├── switch.tsx                 (Radix Switch)
├── table.tsx                  (Data Table) ⭐ HEAVILY USED
├── tabs.tsx                   (Radix Tabs)
├── textarea.tsx               (Multi-line Input)
├── toggle-group.tsx           (Radix ToggleGroup)
├── toggle.tsx                 (Radix Toggle)
├── tooltip.tsx                (Radix Tooltip)
├── use-mobile.ts              (Mobile Detection Hook)
└── utils.ts                   (cn() - Class Name Utility)
```

---

## **Component Usage Frequency**

### **Most Used UI Components:**

1. **ui/button.tsx** (Button)
   - Used in: All pages (headers, actions, forms)
   - Variants: default, outline, ghost, destructive

2. **ui/dropdown-menu.tsx** (DropdownMenu)
   - Used in: Header (notifications, user profile, language)
   - Used in: All table actions, filter menus

3. **ui/table.tsx** (Table Components)
   - Used in: InventoryPage, ProductsPage, CustomersPage, RepairsPage, PurchaseOrdersPage
   - Components: Table, TableHeader, TableRow, TableCell, TableBody

4. **ui/input.tsx** (Input)
   - Used in: Search bars on all pages
   - Used in: Forms in SettingsPage, POSPage

5. **ui/badge.tsx** (Badge)
   - Used in: Status indicators (stock status, repair status, PO status)
   - Used in: Category labels, counts

6. **ui/sheet.tsx** (Sheet)
   - Used in: MobileSidebar (drawer navigation)

7. **recharts** (Chart Components)
   - Used in: Dashboard (LineChart, BarChart, PieChart)
   - Used in: ReportsPage

---

## **Data Flow Architecture**

```
mockData.ts (Single Source of Truth)
├── products[]          → Used by: POSPage, ProductsPage, InventoryPage, Dashboard
├── sales[]             → Used by: Dashboard, ReportsPage
├── customers[]         → Used by: CustomersPage, Dashboard
├── repairs[]           → Used by: RepairsPage, Dashboard (activity feed)
├── purchaseOrders[]    → Used by: PurchaseOrdersPage, InventoryPage
├── salesData[]         → Used by: Dashboard (charts)
├── topProducts[]       → Used by: Dashboard (top products widget)
├── paymentMethodData[] → Used by: Dashboard (pie chart)
└── activities[]        → Used by: Dashboard (recent activity)
```

---

## **Props Flow Diagram**

```
App.tsx
│
├─ currentPage: string ─────────┬──────────────┬─────────────┐
│  (Root State)                 │              │             │
│                               ▼              ▼             ▼
└─ onNavigate: fn ──────────┬─ Sidebar   ─── Header ─── MobileSidebar
                            │   (Read)        (Read/Write) (Read/Write)
                            │
                            ├─ User clicks nav item
                            │  → onNavigate('products')
                            │  → setCurrentPage('products')
                            │  → renderPage() re-renders
                            │  → ProductsPage renders
                            └─ No deep prop drilling
                               (Each page is self-contained)
```

---

## **State Management Pattern**

### **Global State (App-level):**
```typescript
// App.tsx
const [currentPage, setCurrentPage] = useState('dashboard');
// No Redux, Zustand, or Context API
```

### **Page-level State (Isolated):**
```typescript
// POSPage.tsx
const [cart, setCart] = useState<CartItem[]>([]);
const [searchQuery, setSearchQuery] = useState('');

// Dashboard.tsx
const [salesTimeRange, setSalesTimeRange] = useState('Last 7 Days');

// Each page manages its own state independently
// No shared state between pages (except navigation)
```

---

## **Styling Architecture**

### **Tailwind CSS Class Pattern:**
```css
/* Active Navigation Item */
bg-[#be123c]                    /* Cardinal red background */
text-white                       /* White text */
shadow-[0px_4px_6px_-1px_#ffc9c9] /* Pink shadow */

/* Card Container */
bg-white                         /* White background */
rounded-[12px]                   /* 12px border radius (brand standard) */
shadow-sm                        /* Subtle shadow */
border border-gray-100           /* Light border */
```

### **Custom CSS Variables** (theme.css):
```css
--primary: #be123c;              /* Cardinal */
--sidebar: #1f2937;              /* Dark gray */
--background: #F9FAFB;           /* Main background */
```

---

## **Component Creation Patterns**

### **Internal Sub-Components (Same File):**
- `Dashboard.tsx` → `KPICard` (not exported)
- Used when component is only needed within that file

### **Shared UI Components (Separate File):**
- `/ui/button.tsx` → Used across multiple pages
- Radix-based, highly reusable

### **Page Components (Top-level):**
- `/components/Dashboard.tsx`
- `/components/POSPage.tsx`
- Each is a complete feature module

---

## **Dependency Tree (Simplified)**

```
App.tsx
├── react (useState)
├── Sidebar
│   └── lucide-react (icons)
├── Header
│   ├── ui/dropdown-menu
│   ├── lucide-react
│   └── MobileSidebar
│       └── ui/sheet
└── Page Components (Dynamic):
    ├── Dashboard
    │   ├── recharts (LineChart, BarChart, PieChart)
    │   ├── lucide-react (icons)
    │   └── data/mockData
    ├── POSPage
    │   ├── lucide-react
    │   └── data/mockData
    ├── InventoryPage
    │   ├── ui/badge
    │   ├── ui/button
    │   ├── ui/table
    │   └── data/mockData
    └── ProductsPage
        ├── ui/dropdown-menu
        ├── ui/badge
        ├── ui/button
        ├── ui/table
        └── data/mockData
```

---

## **Key Design Patterns**

### **1. Composition Pattern:**
```tsx
<DropdownMenu>
  <DropdownMenuTrigger>
    <Button>Open</Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuItem>Item 1</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

### **2. Render Props / Children:**
```tsx
<ResponsiveContainer width="100%" height="100%">
  <LineChart data={salesOverviewData}>
    <Line dataKey="orders" stroke="#244170" />
  </LineChart>
</ResponsiveContainer>
```

### **3. Conditional Rendering:**
```tsx
{cart.length > 0 ? (
  <div>Cart Items...</div>
) : (
  <div>Empty Cart</div>
)}
```

### **4. Map-based Lists:**
```tsx
{kpiData.map((kpi, idx) => (
  <KPICard key={idx} {...kpi} />
))}
```

---

## **File Size Breakdown**

| Component Category | File Count | Approx. LOC |
|--------------------|-----------|-------------|
| Page Components    | 12        | 3,000-5,000 |
| UI Components      | 38        | 5,000-8,000 |
| Layout Components  | 3         | 500-800     |
| Data/Config        | 1         | 430         |
| Utilities          | 2         | 100         |
| **TOTAL**          | **56**    | **~9,030+** |

---

## **Component Complexity Rating**

| Component        | Lines of Code | Complexity | Dependencies |
|------------------|---------------|------------|--------------|
| Dashboard.tsx    | ~600          | High       | Recharts, mockData |
| POSPage.tsx      | ~500          | High       | mockData, multiple states |
| Header.tsx       | ~170          | Medium     | DropdownMenu, Figma assets |
| Sidebar.tsx      | ~80           | Low        | Icons only |
| InventoryPage.tsx| ~300          | Medium     | Table, Badge, mockData |
| ProductsPage.tsx | ~250          | Medium     | Table, DropdownMenu |

---

## **Future Component Extensions**

### **Potential New Components:**
1. **LoginPage.tsx** (Authentication)
2. **OrderHistoryPage.tsx** (Sales records)
3. **SupplierManagementPage.tsx** (Vendor database)
4. **WarrantyTrackerPage.tsx** (Extended warranties)
5. **BatchOperationsModal.tsx** (Bulk actions)
6. **ReportBuilderPage.tsx** (Custom reports)

---

## **Summary**

**Total Components:** 56+ files  
**Navigation Pattern:** State-based routing (no React Router)  
**Data Source:** Mock data (ready for Supabase migration)  
**UI Library:** Radix UI + Tailwind CSS v4  
**State Management:** Local React hooks (no global store)  
**Responsiveness:** Desktop-first, mobile-optimized  
**Design System:** Gray canvas aesthetic, Cardinal/Teal/Orange/Coral color scheme  
**Component Reusability:** High (38 shared UI components)

This architecture provides a clean separation of concerns with highly reusable UI components, isolated page-level state, and a clear data flow from mockData to individual pages.
