// Mock data for the POS system

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  brand: string;
  price: number;
  cost: number;
  stock: number;
  reorderThreshold: number;
  image: string;
  /** Human-readable variant attributes shown to cashier, e.g. { storage: '128GB', color: 'Titanium' } */
  attributes?: Record<string, string>;
  /** Catalog rule used by POS; only these SKUs require inventory IMEI validation. */
  requiresImei?: boolean;
  variants?: { id: string; name: string; price: number }[];
  barcode?: string;
  warranty?: string;
  specifications?: Record<string, string>;
}

export type StockSyncStatus = 'snapshot' | 'stale' | 'offline';

export interface InventoryLocation {
  id: string;
  name: string;
  code?: string;
  type: 'retail' | 'warehouse';
  active: boolean;
  sellsToCustomers: boolean;
}

export interface BranchInventory {
  branchId: string;
  branch: string;
  onHand: number;
  reserved: number;
  onlinePool: number;
  available: number;
  lastSyncedAt: string;
  syncStatus: StockSyncStatus;
  city?: string;
  distance?: string;
  location?: string;
  transferEligible?: boolean;
}

export interface WarehouseInventory {
  locationId: string;
  location: string;
  supply: number;
  lastSyncedAt: string;
  syncStatus: StockSyncStatus;
  backorderAvailable?: boolean;
  nextReplenishment?: string;
  homeDeliveryEligible?: boolean;
  dispatchEstimate?: string;
  deliveryCutoff?: string;
  deliveryWindow?: string;
  fulfillmentSource?: string;
  deliveryRestriction?: string;
}

export interface InventoryRecord {
  sku: string;
  onHand: number;
  reserved: number;
  onlinePool: number;
  available: number;
  lastSyncedAt: string;
  syncStatus: StockSyncStatus;
  salesFloor: number;
  sealedBackroom: number;
  displayDemo: number;
  damagedQuarantine: number;
  floorLocation: string;
  backroomLocation: string;
  inbound: {
    quantity: number;
    eta: string;
    status: string;
  };
  otherBranches: BranchInventory[];
  warehouse: WarehouseInventory;
  imeiUnits?: {
    imei: string;
    status: 'available' | 'reserved' | 'sold';
  }[];
}

export type WarrantyCoverageStatus = 'verified' | 'review_required' | 'not_covered';

export interface WarrantyLookupRecord {
  invoiceNumber: string;
  serialNumber: string;
  imei?: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  device: string;
  sku: string;
  purchaseDate: string;
  coverageStatus: WarrantyCoverageStatus;
  coverageLabel: string;
  coverageBasis: string;
  coverageEndDate: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  discount: number;
}

export interface Sale {
  id: string;
  branchId: string;
  date: string;
  items: SaleItem[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  customerName?: string;
  cashier: string;
  status: string;
}

export interface ReturnLineItem {
  id: string;
  productId: string;
  productName: string;
  variant: string;
  sku: string;
  quantity: number;
  alreadyReturned: number;
  unitPrice: number;
  discount: number;
  serialNumber?: string;
  imei?: string;
  protectionPlan?: {
    name: string;
    price: number;
    status: 'active' | 'expired' | 'claimed';
    cancellable: boolean;
    startDate: string;
    expiryDate: string;
    coverage: string;
    previousClaims: number;
  };
  eligible: boolean;
  ineligibleReason?: string;
}

export interface ReturnTransaction {
  id: string;
  invoiceNumber: string;
  orderNumber: string;
  receiptBarcode: string;
  branchId: string;
  customerName: string;
  customerPhone: string;
  membershipStatus: string;
  saleDate: string;
  returnWindowDays: number;
  originalRegister: string;
  salesAssociate: string;
  paymentMethod: string;
  maskedPayment: string;
  receiptTotal: number;
  status: 'Completed' | 'Partially Returned' | 'Closed';
  riskFlags: string[];
  items: ReturnLineItem[];
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalPurchases: number;
  lastPurchase: string;
  warrantyItems: number;
}

export interface Repair {
  id: string;
  branchId: string;
  deviceType: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  issue: string;
  status: 'Received' | 'In Repair' | 'Ready' | 'Completed';
  technician: string;
  estimatedCompletion: string;
  cost: number;
  // New fields
  serialNumber: string;
  warrantyStatus: 'Active' | 'Expired' | 'Expiring Soon';
  warrantyExpiryDate: string;
  progress: number; // 0-100
  partsNeeded: { name: string; status: 'In Stock' | 'Ordered' | 'Awaiting Delivery' }[];
  paymentStatus: 'Paid' | 'Pending' | 'Deposit Paid';
  depositAmount?: number;
  priority: 'Urgent' | 'Normal' | 'Low';
  receivedDate: string;
  partsCost: number;
  laborCost: number;
  customerPromise: string;
  lastCustomerContact: string;
  nextCustomerUpdate: string;
}

export interface PurchaseOrder {
  id: string;
  supplier: string;
  orderDate: string;
  expectedDate: string;
  status: 'Pending' | 'Ordered' | 'Shipped' | 'Received';
  items: number;
  total: number;
}

export const products: Product[] = [
  {
    id: 'p1',
    name: 'iPhone 13 Pro',
    sku: 'IP13P-128-GRA',
    category: 'Smartphones',
    brand: 'Apple',
    price: 999,
    cost: 750,
    stock: 25,
    reorderThreshold: 10,
    image: 'https://images.unsplash.com/photo-1592286927505-b7eff29cf121?w=200',
    attributes: { Storage: '128GB', Color: 'Graphite' },
    requiresImei: true,
    barcode: '194252700454',
    warranty: '1-Year DGLAND Base Warranty Eligible',
    specifications: {
      Chipset: 'A15 Bionic · 6-core CPU / 5-core GPU',
      Memory: '6GB RAM',
      Storage: '128GB',
      Display: '6.1-inch Super Retina XDR with ProMotion',
      Color: 'Graphite',
      Connectivity: '5G · Wi-Fi 6 · Bluetooth 5.0',
      'Box contents': 'iPhone, USB-C to Lightning cable',
      Weight: '204 g',
    },
  },
  {
    id: 'p1b',
    name: 'iPhone 13 Pro',
    sku: 'IP13P-256-SIL',
    category: 'Smartphones',
    brand: 'Apple',
    price: 1099,
    cost: 830,
    stock: 14,
    reorderThreshold: 10,
    image: 'https://images.unsplash.com/photo-1592286927505-b7eff29cf121?w=200',
    attributes: { Storage: '256GB', Color: 'Silver' },
    requiresImei: true,
    barcode: '194252700522',
    warranty: '1-Year DGLAND Base Warranty Eligible',
    specifications: {
      Chipset: 'A15 Bionic · 6-core CPU / 5-core GPU',
      Memory: '6GB RAM',
      Storage: '256GB',
      Display: '6.1-inch Super Retina XDR with ProMotion',
      Color: 'Silver',
      Connectivity: '5G · Wi-Fi 6 · Bluetooth 5.0',
      Weight: '204 g',
    },
  },
  {
    id: 'p2',
    name: 'Samsung Galaxy S21 5G',
    sku: 'SGS21-256-GRY',
    category: 'Smartphones',
    brand: 'Samsung',
    price: 849.99,
    cost: 640,
    stock: 18,
    reorderThreshold: 10,
    image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=200',
    attributes: { Storage: '256GB', Color: 'Phantom Gray' },
    requiresImei: true,
    barcode: '887276497301',
    warranty: '1-Year DGLAND Base Warranty Eligible',
    specifications: {
      Processor: 'Exynos 2100 · Octa-core',
      Memory: '8GB RAM',
      Storage: '256GB',
      Display: '6.2-inch Dynamic AMOLED 2X',
      Color: 'Phantom Gray',
      Connectivity: '5G · Wi-Fi 6 · Bluetooth 5.0',
      Weight: '169 g',
    },
  },
  {
    id: 'p3',
    name: 'MacBook Pro 14"',
    sku: 'MBP14-M1P-512',
    category: 'Laptops',
    brand: 'Apple',
    price: 1999,
    cost: 1500,
    stock: 12,
    reorderThreshold: 5,
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=200',
    attributes: { Chip: 'M1 Pro', Storage: '512GB', Color: 'Space Gray' },
    barcode: '194252545777',
    warranty: '1-Year DGLAND Base Warranty Eligible',
    specifications: {
      Processor: 'Apple M1 Pro',
      Memory: '16GB unified memory',
      Storage: '512GB SSD',
      Display: '14.2-inch Liquid Retina XDR',
      Color: 'Space Gray',
      Connectivity: 'Wi-Fi 6 · Bluetooth 5.0 · Thunderbolt 4',
      Weight: '1.6 kg',
    },
  },
  {
    id: 'p4',
    name: 'Dell XPS 15 9510',
    sku: 'XPS15-9510-1TB',
    category: 'Laptops',
    brand: 'Dell',
    price: 1499,
    cost: 1150,
    stock: 8,
    reorderThreshold: 5,
    image: 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=200',
    attributes: { CPU: 'Core i7', Storage: '1TB', RAM: '16GB' },
    barcode: '884116398714',
    warranty: '1-Year DGLAND Base Warranty Eligible',
    specifications: {
      Processor: 'Intel Core i7',
      Memory: '16GB RAM',
      Storage: '1TB SSD',
      Display: '15.6-inch InfinityEdge',
      Connectivity: 'Wi-Fi 6 · Bluetooth 5.1 · Thunderbolt 4',
      Weight: '1.8 kg',
    },
  },
  {
    id: 'p5',
    name: 'AirPods Pro',
    sku: 'APP-GEN1-WHT',
    category: 'Accessories',
    brand: 'Apple',
    price: 249,
    cost: 180,
    stock: 45,
    reorderThreshold: 20,
    image: 'https://images.unsplash.com/photo-1606841837239-c5a1a4a07af7?w=200'
  },
  {
    id: 'p6',
    name: 'Sony WH-1000XM4',
    sku: 'SNYWH1000XM4-BLK',
    category: 'Accessories',
    brand: 'Sony',
    price: 349.99,
    cost: 250,
    stock: 22,
    reorderThreshold: 15,
    image: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=200'
  },
  {
    id: 'p7',
    name: 'PlayStation 5',
    sku: 'PS5-DISC-WHT',
    category: 'Gaming',
    brand: 'Sony',
    price: 499,
    cost: 380,
    stock: 6,
    reorderThreshold: 8,
    image: 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=200'
  },
  {
    id: 'p8',
    name: 'Xbox Series X',
    sku: 'XSX-1TB-BLK',
    category: 'Gaming',
    brand: 'Microsoft',
    price: 499,
    cost: 380,
    stock: 5,
    reorderThreshold: 8,
    image: 'https://images.unsplash.com/photo-1621259182978-fbf93132d53d?w=200'
  },
  {
    id: 'p9',
    name: 'LG OLED 55" TV',
    sku: 'LG-OLED55-C1',
    category: 'TVs',
    brand: 'LG',
    price: 1799,
    cost: 1350,
    stock: 4,
    reorderThreshold: 3,
    image: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=200'
  },
  {
    id: 'p10',
    name: 'Samsung 65" Neo QLED',
    sku: 'SAMS-QN90A65',
    category: 'TVs',
    brand: 'Samsung',
    price: 2199.99,
    cost: 1650,
    stock: 3,
    reorderThreshold: 3,
    image: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=200'
  },
  {
    id: 'p11',
    name: 'iPad Air (4th gen)',
    sku: 'IPAD-AIR4-256-BLU',
    category: 'Tablets',
    brand: 'Apple',
    price: 749,
    cost: 560,
    stock: 15,
    reorderThreshold: 8,
    image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=200'
  },
  {
    id: 'p12',
    name: 'USB-C Cable',
    sku: 'USBC-2M-BLK',
    category: 'Accessories',
    brand: 'Generic',
    price: 19,
    cost: 8,
    stock: 150,
    reorderThreshold: 50,
    image: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=200'
  }
];

export const inventoryLocations: InventoryLocation[] = [
  {
    id: 'tehran-chaarsoo',
    name: 'Tehran Branch',
    code: '650',
    type: 'retail',
    active: true,
    sellsToCustomers: true,
  },
  {
    id: 'tehran-palladium',
    name: 'Tehran — Palladium',
    type: 'retail',
    active: true,
    sellsToCustomers: true,
  },
  {
    id: 'tehran-kourosh',
    name: 'Tehran — Kourosh',
    type: 'retail',
    active: true,
    sellsToCustomers: true,
  },
  {
    id: 'central-warehouse',
    name: 'Central Warehouse — Tehran',
    type: 'warehouse',
    active: true,
    sellsToCustomers: false,
  },
];

export const retailBranches = inventoryLocations.filter(
  (location) => location.type === 'retail' && location.active,
);
export const centralWarehouse = inventoryLocations.find(
  (location) => location.type === 'warehouse',
)!;
export const DEFAULT_BRANCH_ID = 'tehran-chaarsoo';
export const WORK_BRANCH = 'Tehran Branch';
export const VIEWING_BRANCH = 'Tehran Branch';
export const INVENTORY_SNAPSHOT_LABEL = 'Inventory snapshot';

const reservedBySku: Record<string, number> = {
  'IP13P-128-GRA': 3,
  'IP13P-256-SIL': 2,
  'SGS21-256-GRY': 4,
  'MBP14-M1P-512': 1,
  'XPS15-9510-1TB': 2,
  'APP-GEN1-WHT': 8,
  'SNYWH1000XM4-BLK': 3,
  'PS5-DISC-WHT': 4,
  'XSX-1TB-BLK': 4,
  'LG-OLED55-C1': 1,
  'SAMS-QN90A65': 1,
  'IPAD-AIR4-256-BLU': 2,
  'USBC-2M-BLK': 24,
};

const onlinePoolBySku: Record<string, number> = {
  'IP13P-128-GRA': 2,
  'IP13P-256-SIL': 1,
  'SGS21-256-GRY': 2,
  'MBP14-M1P-512': 1,
  'XPS15-9510-1TB': 1,
  'APP-GEN1-WHT': 4,
  'SNYWH1000XM4-BLK': 2,
  'PS5-DISC-WHT': 1,
  'XSX-1TB-BLK': 1,
  'LG-OLED55-C1': 0,
  'SAMS-QN90A65': 1,
  'IPAD-AIR4-256-BLU': 1,
  'USBC-2M-BLK': 12,
};

const syncStatusBySku: Partial<Record<string, StockSyncStatus>> = {
  'PS5-DISC-WHT': 'stale',
  'XSX-1TB-BLK': 'offline',
};

const imeiUnitsBySku: Record<string, InventoryRecord['imeiUnits']> = {
  'IP13P-128-GRA': [
    { imei: '356938035643809', status: 'available' },
    { imei: '356938035643817', status: 'available' },
    { imei: '356938035643825', status: 'sold' },
  ],
  'IP13P-256-SIL': [
    { imei: '356938035643833', status: 'available' },
    { imei: '356938035643841', status: 'reserved' },
  ],
  'SGS21-256-GRY': [
    { imei: '352099001761481', status: 'available' },
    { imei: '352099001761499', status: 'available' },
  ],
};

export const inventoryRecords: InventoryRecord[] = products.map((product, index) => {
  const reserved = reservedBySku[product.sku] ?? 0;
  const onlinePool = onlinePoolBySku[product.sku] ?? 0;
  const displayDemo = product.category === 'Accessories' ? 0 : 1;
  const damagedQuarantine = index % 6 === 4 ? 1 : 0;
  const sellablePhysical = Math.max(0, product.stock - displayDemo - damagedQuarantine);
  const salesFloor = Math.min(sellablePhysical, Math.max(1, Math.ceil(sellablePhysical * 0.4)));
  const sealedBackroom = Math.max(0, sellablePhysical - salesFloor);
  const available = Math.max(0, salesFloor + sealedBackroom - reserved - onlinePool);
  const northOnHand = Math.max(0, Math.round(product.stock * 0.6) + (index % 4));
  const northReserved = Math.min(northOnHand, index % 3);
  const northOnlinePool = Math.min(northOnHand - northReserved, (index + 1) % 2);
  const westOnHand = Math.max(0, Math.round(product.stock * 0.35) + ((index + 2) % 5));
  const westReserved = Math.min(westOnHand, (index + 1) % 3);
  const westOnlinePool = Math.min(westOnHand - westReserved, index % 2);

  return {
    sku: product.sku,
    onHand: product.stock,
    reserved,
    onlinePool,
    available,
    salesFloor,
    sealedBackroom,
    displayDemo,
    damagedQuarantine,
    floorLocation: `Aisle ${String.fromCharCode(65 + (index % 5))}-${(index % 4) + 1}`,
    backroomLocation: `Secure zone B${(index % 3) + 1} · Bin ${String(index + 12).padStart(2, '0')}`,
    inbound: {
      quantity: (index + 2) * 2,
      eta: index % 3 === 0 ? 'Tomorrow · 10:30 AM' : 'Dec 27 · 2:00 PM',
      status: 'In transit',
    },
    lastSyncedAt: product.sku === 'XSX-1TB-BLK'
      ? '2021-12-24T11:58:00'
      : product.sku === 'PS5-DISC-WHT'
        ? '2021-12-24T12:31:00'
        : '2021-12-24T12:45:00',
    syncStatus: syncStatusBySku[product.sku] ?? 'snapshot',
    imeiUnits: imeiUnitsBySku[product.sku],
    otherBranches: [
      {
        branchId: 'tehran-palladium',
        branch: 'Tehran — Palladium',
        onHand: northOnHand,
        reserved: northReserved,
        onlinePool: northOnlinePool,
        available: northOnHand - northReserved - northOnlinePool,
        lastSyncedAt: index % 5 === 0
          ? '2021-12-24T12:22:00'
          : '2021-12-24T12:43:00',
        syncStatus: index % 5 === 0 ? 'stale' : 'snapshot',
        city: 'Tehran',
        distance: '8.4 km',
        location: `Aisle ${String.fromCharCode(66 + (index % 4))}-${(index % 3) + 1}`,
        transferEligible: true,
      },
      {
        branchId: 'tehran-kourosh',
        branch: 'Tehran — Kourosh',
        onHand: westOnHand,
        reserved: westReserved,
        onlinePool: westOnlinePool,
        available: westOnHand - westReserved - westOnlinePool,
        lastSyncedAt: '2021-12-24T12:41:00',
        syncStatus: 'snapshot',
        city: 'Tehran',
        distance: '13.2 km',
        location: `Aisle ${String.fromCharCode(67 + (index % 3))}-${(index % 4) + 1}`,
        transferEligible: true,
      },
    ],
    warehouse: {
      locationId: centralWarehouse.id,
      location: centralWarehouse.name,
      supply: Math.max(4, Math.round(product.stock * 2.4) + (index % 7)),
      lastSyncedAt: '2021-12-24T12:40:00',
      syncStatus: 'snapshot',
      backorderAvailable: true,
      nextReplenishment: index % 2 === 0 ? 'Dec 27, 2021' : 'Dec 29, 2021',
      homeDeliveryEligible: product.category !== 'TVs',
      dispatchEstimate: 'Within 4 business hours',
      deliveryCutoff: 'Available until 4:00 PM',
      deliveryWindow: 'Next business day · 9:00 AM–6:00 PM',
      fulfillmentSource: centralWarehouse.name,
      deliveryRestriction: product.category === 'TVs'
        ? 'Store pickup only · oversized-item routing unavailable'
        : undefined,
    },
  };
});

export const getInventoryRecord = (sku: string, branchId = DEFAULT_BRANCH_ID) => {
  const record = inventoryRecords.find((item) => item.sku === sku);

  if (!record) {
    throw new Error(`Missing inventory snapshot for SKU ${sku}`);
  }

  const defaultBranch = inventoryLocations.find(
    (location) => location.id === DEFAULT_BRANCH_ID,
  )!;
  const branchRecords: BranchInventory[] = [
    {
      branchId: defaultBranch.id,
      branch: defaultBranch.name,
      onHand: record.onHand,
      reserved: record.reserved,
      onlinePool: record.onlinePool,
      available: record.available,
      lastSyncedAt: record.lastSyncedAt,
      syncStatus: record.syncStatus,
    },
    ...record.otherBranches,
  ];
  const selectedBranch = branchRecords.find((branch) => branch.branchId === branchId);

  if (!selectedBranch) {
    throw new Error(`Missing retail branch inventory for ${branchId}`);
  }

  return {
    ...record,
    onHand: selectedBranch.onHand,
    reserved: selectedBranch.reserved,
    onlinePool: selectedBranch.onlinePool,
    available: selectedBranch.available,
    lastSyncedAt: selectedBranch.lastSyncedAt,
    syncStatus: selectedBranch.syncStatus,
    imeiUnits: record.imeiUnits,
    otherBranches: branchRecords.filter((branch) => branch.branchId !== branchId),
  };
};

export const warrantyLookupRecords: WarrantyLookupRecord[] = [
  {
    invoiceNumber: 'INV-2021-1048',
    serialNumber: 'A1234567890',
    imei: '356938035643809',
    customerName: 'Amir Hosseini',
    customerPhone: '(555) 123-4567',
    customerEmail: 'amir.hosseini@email.com',
    device: 'iPhone 13 Pro',
    sku: 'IP13P-128-GRA',
    purchaseDate: '2021-10-01',
    coverageStatus: 'verified',
    coverageLabel: 'Coverage verified',
    coverageBasis: 'Invoice, serial, and IMEI match an active protection plan that includes accidental screen damage.',
    coverageEndDate: '2021-12-31',
  },
  {
    invoiceNumber: 'INV-2021-0312',
    serialNumber: 'B1234567890',
    customerName: 'Leila Jafari',
    customerPhone: '(555) 456-7890',
    customerEmail: 'leila.jafari@email.com',
    device: 'MacBook Air M1',
    sku: 'MBA-M1-256-SLV',
    purchaseDate: '2021-01-10',
    coverageStatus: 'not_covered',
    coverageLabel: 'Not covered',
    coverageBasis: 'The matched invoice has no extended plan and the standard coverage period ended before this request.',
    coverageEndDate: '2021-11-30',
  },
  {
    invoiceNumber: 'INV-2021-1197',
    serialNumber: 'C1234567890',
    imei: '352099001761481',
    customerName: 'Sara Moradi',
    customerPhone: '(555) 234-5678',
    customerEmail: 'sara.moradi@email.com',
    device: 'Samsung Galaxy S21 5G',
    sku: 'SGS21-256-GRY',
    purchaseDate: '2021-03-15',
    coverageStatus: 'review_required',
    coverageLabel: 'Manual review required',
    coverageBasis: 'The device and invoice match, but liquid damage coverage depends on the attached protection-plan terms.',
    coverageEndDate: '2021-12-31',
  },
];

export const sales: Sale[] = [
  {
    id: 'S001',
    branchId: 'tehran-chaarsoo',
    date: '2021-12-24T10:30:00',
    items: [
      { productId: 'p1', productName: 'iPhone 13 Pro', quantity: 1, price: 999, discount: 0 },
      { productId: 'p5', productName: 'AirPods Pro', quantity: 1, price: 249, discount: 20 }
    ],
    subtotal: 1228,
    tax: 122.8,
    total: 1350.8,
    paymentMethod: 'Credit Card',
    customerName: 'Amir Hosseini',
    cashier: 'Zahra Kohan',
    status: 'Completed'
  },
  {
    id: 'S002',
    branchId: 'tehran-chaarsoo',
    date: '2021-12-24T11:15:00',
    items: [
      { productId: 'p3', productName: 'MacBook Pro 14"', quantity: 1, price: 1999, discount: 0 }
    ],
    subtotal: 1999,
    tax: 199.9,
    total: 2198.9,
    paymentMethod: 'Credit Card',
    customerName: 'Sara Moradi',
    cashier: 'Zahra Kohan',
    status: 'Completed'
  },
  {
    id: 'S003',
    branchId: 'tehran-chaarsoo',
    date: '2021-12-24T12:45:00',
    items: [
      { productId: 'p7', productName: 'PlayStation 5', quantity: 1, price: 499, discount: 0 },
      { productId: 'p12', productName: 'USB-C Cable', quantity: 2, price: 19, discount: 0 }
    ],
    subtotal: 537,
    tax: 53.7,
    total: 590.7,
    paymentMethod: 'Cash',
    customerName: 'Mehdi Rahimi',
    cashier: 'Zahra Kohan',
    status: 'Completed'
  }
];

export const returnTransactions: ReturnTransaction[] = [
  {
    id: 'TXN-1048',
    invoiceNumber: 'INV-2021-1048',
    orderNumber: 'ORD-1048',
    receiptBarcode: '626104800019',
    branchId: 'tehran-chaarsoo',
    customerName: 'Amir Hosseini',
    customerPhone: '(555) 123-4567',
    membershipStatus: 'DGLAND Plus · Gold',
    saleDate: '2021-12-18T14:20:00',
    returnWindowDays: 14,
    originalRegister: 'Register 03',
    salesAssociate: 'Zahra Kohan',
    paymentMethod: 'Debit Card',
    maskedPayment: 'Saman Bank Debit Card •••• 9921',
    receiptTotal: 1350.8,
    status: 'Completed',
    riskFlags: [],
    items: [
      {
        id: 'LI-1048-1',
        productId: 'p1',
        productName: 'iPhone 13 Pro',
        variant: '128GB · Graphite',
        sku: 'IP13P-128-GRA',
        quantity: 1,
        alreadyReturned: 0,
        unitPrice: 999,
        discount: 0,
        serialNumber: 'A1234567890',
        imei: '356938035643809',
        protectionPlan: {
          name: 'DGLAND Plus 2-Year Protection',
          price: 119.88,
          status: 'active',
          cancellable: true,
          startDate: 'Dec 18, 2021',
          expiryDate: 'Dec 17, 2023',
          coverage: 'Mechanical failure and accidental screen damage',
          previousClaims: 0,
        },
        eligible: true,
      },
      {
        id: 'LI-1048-2',
        productId: 'p5',
        productName: 'AirPods Pro',
        variant: 'White · 1st Generation',
        sku: 'APP-GEN1-WHT',
        quantity: 1,
        alreadyReturned: 0,
        unitPrice: 249,
        discount: 20,
        eligible: true,
      },
    ],
  },
  {
    id: 'TXN-1197',
    invoiceNumber: 'INV-2021-1197',
    orderNumber: 'ORD-1197',
    receiptBarcode: '626119700024',
    branchId: 'tehran-chaarsoo',
    customerName: 'Sara Moradi',
    customerPhone: '(555) 234-5678',
    membershipStatus: 'DGLAND Plus · Member',
    saleDate: '2021-12-10T11:10:00',
    returnWindowDays: 14,
    originalRegister: 'Register 01',
    salesAssociate: 'Ali Rezaei',
    paymentMethod: 'Credit Card',
    maskedPayment: 'Mellat Credit Card •••• 4472',
    receiptTotal: 934.99,
    status: 'Partially Returned',
    riskFlags: ['Previous return on this invoice'],
    items: [
      {
        id: 'LI-1197-1',
        productId: 'p2',
        productName: 'Samsung Galaxy S21 5G',
        variant: '256GB · Phantom Gray',
        sku: 'SGS21-256-GRY',
        quantity: 1,
        alreadyReturned: 0,
        unitPrice: 849.99,
        discount: 0,
        serialNumber: 'C1234567890',
        imei: '352099001761481',
        protectionPlan: {
          name: 'DGLAND Plus Device Protection',
          price: 85,
          status: 'active',
          cancellable: false,
          startDate: 'Dec 10, 2021',
          expiryDate: 'Dec 9, 2023',
          coverage: 'Mechanical failure; liquid damage requires review',
          previousClaims: 1,
        },
        eligible: true,
      },
    ],
  },
  {
    id: 'TXN-0312',
    invoiceNumber: 'INV-2021-0312',
    orderNumber: 'ORD-0312',
    receiptBarcode: '626031200031',
    branchId: 'tehran-chaarsoo',
    customerName: 'Leila Jafari',
    customerPhone: '(555) 456-7890',
    membershipStatus: 'DGLAND Plus · Platinum',
    saleDate: '2021-10-10T09:45:00',
    returnWindowDays: 14,
    originalRegister: 'Register 02',
    salesAssociate: 'Zahra Kohan',
    paymentMethod: 'Credit Card',
    maskedPayment: 'Parsian Credit Card •••• 1804',
    receiptTotal: 2198.9,
    status: 'Completed',
    riskFlags: ['Outside standard return window'],
    items: [
      {
        id: 'LI-0312-1',
        productId: 'p3',
        productName: 'MacBook Pro 14"',
        variant: 'M1 Pro · 512GB · Space Gray',
        sku: 'MBP14-M1P-512',
        quantity: 1,
        alreadyReturned: 0,
        unitPrice: 1999,
        discount: 0,
        serialNumber: 'B1234567890',
        protectionPlan: {
          name: 'Manufacturer Warranty',
          price: 0,
          status: 'active',
          cancellable: false,
          startDate: 'Oct 10, 2021',
          expiryDate: 'Oct 9, 2022',
          coverage: 'Manufacturer defects',
          previousClaims: 0,
        },
        eligible: true,
      },
    ],
  },
  {
    id: 'TXN-5003',
    invoiceNumber: 'INV-2021-5003',
    orderNumber: 'ORD-5003',
    receiptBarcode: '626500300046',
    branchId: 'tehran-chaarsoo',
    customerName: 'Mehdi Rahimi',
    customerPhone: '(555) 345-6789',
    membershipStatus: 'Standard Customer',
    saleDate: '2021-12-20T12:45:00',
    returnWindowDays: 14,
    originalRegister: 'Register 04',
    salesAssociate: 'Ali Rezaei',
    paymentMethod: 'Cash',
    maskedPayment: 'Cash tender',
    receiptTotal: 590.7,
    status: 'Closed',
    riskFlags: [],
    items: [
      {
        id: 'LI-5003-1',
        productId: 'p7',
        productName: 'PlayStation 5',
        variant: 'Disc Edition · White',
        sku: 'PS5-DISC-WHT',
        quantity: 1,
        alreadyReturned: 1,
        unitPrice: 499,
        discount: 0,
        serialNumber: 'PS5A1048001',
        eligible: false,
        ineligibleReason: 'All purchased units were already returned',
      },
    ],
  },
];

export const customers: Customer[] = [
  {
    id: 'c1',
    name: 'Amir Hosseini',
    email: 'amir.hosseini@email.com',
    phone: '(555) 123-4567',
    totalPurchases: 2800.75,
    lastPurchase: '2021-12-24',
    warrantyItems: 2
  },
  {
    id: 'c2',
    name: 'Sara Moradi',
    email: 'sara.moradi@email.com',
    phone: '(555) 234-5678',
    totalPurchases: 4100.00,
    lastPurchase: '2021-12-24',
    warrantyItems: 3
  },
  {
    id: 'c3',
    name: 'Mehdi Rahimi',
    email: 'mehdi.rahimi@email.com',
    phone: '(555) 345-6789',
    totalPurchases: 1650.50,
    lastPurchase: '2021-12-24',
    warrantyItems: 1
  },
  {
    id: 'c4',
    name: 'Leila Jafari',
    email: 'leila.jafari@email.com',
    phone: '(555) 456-7890',
    totalPurchases: 6900.25,
    lastPurchase: '2021-12-23',
    warrantyItems: 5
  }
];

export const repairs: Repair[] = [
  {
    id: 'R001',
    branchId: 'tehran-chaarsoo',
    deviceType: 'iPhone 13 Pro',
    customerName: 'Amir Hosseini',
    customerPhone: '(555) 123-4567',
    customerEmail: 'amir.hosseini@email.com',
    issue: 'Cracked screen replacement',
    status: 'In Repair',
    technician: 'Arman Mohammadi',
    estimatedCompletion: '2021-12-26',
    cost: 279,
    // New fields
    serialNumber: 'A1234567890',
    warrantyStatus: 'Active',
    warrantyExpiryDate: '2021-12-31',
    progress: 50,
    partsNeeded: [
      { name: 'Screen', status: 'In Stock' },
      { name: 'Adhesive', status: 'Ordered' }
    ],
    paymentStatus: 'Pending',
    depositAmount: 100,
    priority: 'Urgent',
    receivedDate: '2021-12-24',
    partsCost: 150,
    laborCost: 129,
    customerPromise: 'Diagnosis update by Dec 25, 2021, 4:00 PM',
    lastCustomerContact: 'SMS sent Dec 24, 2021, 2:15 PM',
    nextCustomerUpdate: 'Notify when adhesive delivery is confirmed',
  },
  {
    id: 'R002',
    branchId: 'tehran-chaarsoo',
    deviceType: 'MacBook Air M1',
    customerName: 'Leila Jafari',
    customerPhone: '(555) 456-7890',
    customerEmail: 'leila.jafari@email.com',
    issue: 'Battery replacement',
    status: 'Ready',
    technician: 'Arman Mohammadi',
    estimatedCompletion: '2021-12-24',
    cost: 129,
    // New fields
    serialNumber: 'B1234567890',
    warrantyStatus: 'Expired',
    warrantyExpiryDate: '2021-11-30',
    progress: 100,
    partsNeeded: [
      { name: 'Battery', status: 'In Stock' }
    ],
    paymentStatus: 'Paid',
    priority: 'Normal',
    receivedDate: '2021-12-23',
    partsCost: 90,
    laborCost: 39,
    customerPromise: 'Ready for pickup on Dec 24, 2021',
    lastCustomerContact: 'Call completed Dec 24, 2021, 1:10 PM',
    nextCustomerUpdate: 'Send pickup reminder',
  },
  {
    id: 'R003',
    branchId: 'tehran-chaarsoo',
    deviceType: 'Samsung Galaxy S21 5G',
    customerName: 'Sara Moradi',
    customerPhone: '(555) 234-5678',
    customerEmail: 'sara.moradi@email.com',
    issue: 'Water damage assessment',
    status: 'Received',
    technician: 'Niloofar Ahmadi',
    estimatedCompletion: '2021-12-28',
    cost: 149,
    // New fields
    serialNumber: 'C1234567890',
    warrantyStatus: 'Expiring Soon',
    warrantyExpiryDate: '2021-12-31',
    progress: 10,
    partsNeeded: [
      { name: 'Water Damage Kit', status: 'Awaiting Delivery' }
    ],
    paymentStatus: 'Deposit Paid',
    depositAmount: 50,
    priority: 'Low',
    receivedDate: '2021-12-24',
    partsCost: 75,
    laborCost: 74,
    customerPromise: 'Eligibility update by Dec 26, 2021',
    lastCustomerContact: 'Intake confirmation sent Dec 24, 2021, 11:30 AM',
    nextCustomerUpdate: 'Explain eligibility decision after review',
  }
];

export const purchaseOrders: PurchaseOrder[] = [
  {
    id: 'PO001',
    supplier: 'Apple Distribution',
    orderDate: '2021-12-20',
    expectedDate: '2021-12-27',
    status: 'Shipped',
    items: 50,
    total: 42500
  },
  {
    id: 'PO002',
    supplier: 'Samsung Electronics',
    orderDate: '2021-12-21',
    expectedDate: '2021-12-28',
    status: 'Ordered',
    items: 30,
    total: 25500
  },
  {
    id: 'PO003',
    supplier: 'Tech Accessories Inc.',
    orderDate: '2021-12-22',
    expectedDate: '2021-12-26',
    status: 'Shipped',
    items: 200,
    total: 7600
  }
];

export const salesData = [
  { date: '12/18', sales: 0 },
  { date: '12/19', sales: 0 },
  { date: '12/20', sales: 0 },
  { date: '12/21', sales: 0 },
  { date: '12/22', sales: 0 },
  { date: '12/23', sales: 0 },
  { date: '12/24', sales: 4140.4 }
];

export const topProducts = [
  { name: 'USB-C Cable', sales: 2, revenue: 38 },
  { name: 'iPhone 13 Pro', sales: 1, revenue: 999 },
  { name: 'MacBook Pro 14"', sales: 1, revenue: 1999 },
  { name: 'AirPods Pro', sales: 1, revenue: 229 },
  { name: 'PlayStation 5', sales: 1, revenue: 499 }
];

export const paymentMethodData = [
  { name: 'Credit Card', value: 65 },
  { name: 'Cash', value: 20 },
  { name: 'Digital Wallet', value: 15 }
];

export const activities = [
  {
    id: 'a1',
    type: 'sale',
    description: 'Sale #S003 completed - $590.70',
    time: '5 min ago',
    user: 'Zahra Kohan'
  },
  {
    id: 'a2',
    type: 'repair',
    description: 'Repair R002 marked as Ready',
    time: '15 min ago',
    user: 'Arman Mohammadi'
  },
  {
    id: 'a3',
    type: 'sale',
    description: 'Sale #S002 completed - $2,198.90',
    time: '1 hour ago',
    user: 'Zahra Kohan'
  },
  {
    id: 'a4',
    type: 'stock',
    description: `Low stock alert: PlayStation 5 (${getInventoryRecord('PS5-DISC-WHT').available} sellable)`,
    time: '2 hours ago',
    user: 'System'
  },
  {
    id: 'a5',
    type: 'price',
    description: 'Price updated: AirPods Pro - $249',
    time: '3 hours ago',
    user: 'Manager'
  }
];
