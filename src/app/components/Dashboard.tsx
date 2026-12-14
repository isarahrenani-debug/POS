import {
  IconPackage,
  IconArrowRight,
} from '@tabler/icons-react';
import {
  AlertTriangle,
  BadgePercent,
  CircleDollarSign,
  CircleCheck,
  Clock3,
  CreditCard,
  Info,
  type LucideIcon,
  MonitorCheck,
  PauseCircle,
  Printer,
  ReceiptText,
  ScanLine,
  ShoppingBag,
  ShoppingCart,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
  DEFAULT_BRANCH_ID,
  repairs,
  sales,
} from '../data/mockData';
import { useProductCatalog } from '../context/ProductCatalogContext';
import { useWorkingBranch } from '../context/WorkingBranchContext';
import { useInventoryOperations } from '../context/InventoryOperationsContext';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { ProductIdentity } from './ProductIdentity';
import { formatCurrency } from '../../utils/currency';

interface KPICardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  tone?: 'blue' | 'teal' | 'red' | 'sky';
  actionLabel: string;
  onAction: () => void;
}

function KPICard({
  title,
  value,
  icon: Icon,
  tone = 'blue',
  actionLabel,
  onAction,
}: KPICardProps) {
  const toneClass = {
    blue: 'bg-[#E8F0F8] text-[#285DE1]',
    teal: 'bg-[#E6F8F6] text-[#00A69E]',
    red: 'bg-[#FEECEC] text-[#EF4444]',
    sky: 'bg-[#EAF6FC] text-[#65BCE8]',
  }[tone];

  return (
    <div className="rounded-[14px] bg-[#F5F5F5] p-4">
      <div className={`flex h-9 w-9 items-center justify-center rounded-full ${toneClass}`}>
        <Icon size={17} aria-hidden="true" />
      </div>
      <div className="mt-4 text-xs font-medium text-[#4D4D4D]">{title}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight text-[#1E1E1E]">{value}</div>
      <Button
        variant="link"
        size="sm"
        onClick={onAction}
        className="mt-2 h-auto p-0 text-xs text-[#285DE1]"
      >
        {actionLabel}
        <IconArrowRight size={14} stroke={1.75} />
      </Button>
    </div>
  );
}

interface DashboardProps {
  onNavigate: (page: string) => void;
}

type DashboardTab = 'overview' | 'sales' | 'operations';

interface ActionItem {
  id: string;
  category: 'inventory' | 'service' | 'transfer';
  title: string;
  impact: string;
  status: string;
  priority: 'critical' | 'high' | 'normal';
  destination: string;
  actionLabel: string;
  owner?: string;
  dueDate?: string;
  dueSortKey?: string;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { products } = useProductCatalog();
  const { activeBranch } = useWorkingBranch();
  const {
    getInventoryRecord: getSharedInventoryRecord,
    transferRequests,
  } = useInventoryOperations();
  const getInventoryRecord = (sku: string) =>
    getSharedInventoryRecord(sku, activeBranch?.id ?? DEFAULT_BRANCH_ID);
  const [salesTimeRange, setSalesTimeRange] = useState('December');
  const [purchaseTimeRange, setPurchaseTimeRange] = useState('December');
  const [activityTimeRange, setActivityTimeRange] = useState('Today');
  const [actionsExpanded, setActionsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');

  // Shared inventory data keeps the KPI, action queue, and detail widget aligned.
  const lowStockList = products
    .filter((product) => {
      const available = getInventoryRecord(product.sku).available;
      return available <= product.reorderThreshold;
    })
    .map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      rawSku: product.sku,
      attributes: product.attributes,
      image: product.image,
      count: getInventoryRecord(product.sku).available,
      syncStatus: getInventoryRecord(product.sku).syncStatus,
      lastSyncedAt: getInventoryRecord(product.sku).lastSyncedAt,
    }))
    .sort((a, b) => {
      const priority = (item: typeof a) =>
        item.syncStatus === 'offline' ? 0 : item.count === 0 ? 1 : item.syncStatus === 'stale' ? 2 : 3;
      return priority(a) - priority(b) || a.count - b.count;
    });

  const activeBranchId = activeBranch?.id ?? DEFAULT_BRANCH_ID;
  const branchRepairs = repairs.filter((repair) => repair.branchId === activeBranchId);
  const urgentRepair = branchRepairs.find((repair) => repair.priority === 'Urgent');
  const waitingPartRepair = branchRepairs.find((repair) =>
    repair.partsNeeded.some((part) => part.status === 'Awaiting Delivery')
  );
  const priorityRank: Record<ActionItem['priority'], number> = {
    critical: 0,
    high: 1,
    normal: 2,
  };
  const priorityInventoryItem = lowStockList[0];
  const inventoryPriority: ActionItem['priority'] = priorityInventoryItem?.syncStatus === 'offline'
    ? 'critical'
    : priorityInventoryItem?.count === 0 || priorityInventoryItem?.syncStatus === 'stale'
      ? 'high'
      : 'normal';
  const transferActions: ActionItem[] = transferRequests
    .filter((request) => {
      const relatesToBranch = request.destinationBranchId === activeBranchId
        || request.sourceLocationId === activeBranchId;
      const needsAttention = ['pending_approval', 'approved', 'in_transit'].includes(request.status);
      return relatesToBranch && needsAttention;
    })
    .map((request) => ({
      id: request.id,
      category: 'transfer',
      title: request.status === 'pending_approval'
        ? `Transfer ${request.id} requires approval`
        : request.status === 'in_transit'
          ? `Transfer ${request.id} is awaiting receipt`
          : `Approved transfer ${request.id} needs dispatch`,
      impact: `${request.quantity} units of ${request.sku} · ${request.sourceLocationName} → ${request.destinationBranchName}. Destination stock remains unchanged until receipt.`,
      status: request.status === 'pending_approval'
        ? 'Pending approval'
        : request.status === 'in_transit'
          ? 'Awaiting receipt'
          : 'Approved',
      priority: request.status === 'pending_approval' || request.status === 'in_transit'
        ? 'high'
        : 'normal',
      destination: `inventory:${request.sku}`,
      actionLabel: request.status === 'pending_approval'
        ? 'Review transfer'
        : request.status === 'in_transit'
          ? 'Confirm receipt'
          : 'Open inventory detail',
      owner: request.status === 'pending_approval' ? 'Store Manager' : 'Inventory Team',
      dueDate: request.requestedAt,
      dueSortKey: '2021-12-24T13:10:00',
    }));

  const actionItems: ActionItem[] = [
    ...(priorityInventoryItem ? [{
      id: `inventory-${priorityInventoryItem.rawSku}`,
      category: 'inventory' as const,
      title: priorityInventoryItem.syncStatus === 'offline'
        ? `${priorityInventoryItem.name} availability is unknown`
        : priorityInventoryItem.syncStatus === 'stale'
          ? `${priorityInventoryItem.name} requires stock verification`
          : priorityInventoryItem.count === 0
            ? `${priorityInventoryItem.name} is out of stock`
            : `${priorityInventoryItem.name} is below threshold`,
      impact: priorityInventoryItem.syncStatus === 'offline'
        ? `Last synced ${new Date(priorityInventoryItem.lastSyncedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} · Sellable stock cannot be verified.`
        : priorityInventoryItem.syncStatus === 'stale'
          ? `Last synced ${new Date(priorityInventoryItem.lastSyncedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} · Physical verification is required before sale.`
          : `${lowStockList.length} SKUs need attention at this branch. Review replenishment or transfer options.`,
      status: priorityInventoryItem.syncStatus === 'offline'
        ? 'Availability unknown'
        : priorityInventoryItem.syncStatus === 'stale'
          ? 'Verification required'
          : priorityInventoryItem.count === 0
            ? 'Out of stock'
            : 'Low stock',
      priority: inventoryPriority,
      destination: `inventory:${priorityInventoryItem.rawSku}`,
      actionLabel: 'Review SKU inventory',
      owner: 'Inventory Team',
    }] : []),
    ...(urgentRepair ? [{
      id: urgentRepair.id,
      category: 'service' as const,
      title: `${urgentRepair.id} · ${urgentRepair.deviceType}`,
      impact: `Customer is waiting. The case remains ${urgentRepair.status.toLowerCase()}: ${urgentRepair.issue}.`,
      status: urgentRepair.status,
      priority: 'high' as const,
      destination: `repairs:${urgentRepair.id}`,
      actionLabel: 'Open repair',
      owner: urgentRepair.technician,
      dueDate: urgentRepair.estimatedCompletion,
      dueSortKey: urgentRepair.estimatedCompletion,
    }] : []),
    ...(waitingPartRepair ? [{
      id: waitingPartRepair.id,
      category: 'service' as const,
      title: `${waitingPartRepair.id} · ${waitingPartRepair.deviceType}`,
      impact: `${waitingPartRepair.partsNeeded.find((part) => part.status === 'Awaiting Delivery')?.name} is awaiting delivery and blocks the repair.`,
      status: 'Waiting for part',
      priority: 'normal' as const,
      destination: `repairs:${waitingPartRepair.id}`,
      actionLabel: 'Open repair',
      owner: waitingPartRepair.technician,
      dueDate: waitingPartRepair.estimatedCompletion,
      dueSortKey: waitingPartRepair.estimatedCompletion,
    }] : []),
    ...transferActions,
  ].sort((a, b) => {
    const priorityDifference = priorityRank[a.priority] - priorityRank[b.priority];
    if (priorityDifference !== 0) return priorityDifference;
    // Fallback for equal priority: due metadata first, then a stable record identifier.
    return (a.dueSortKey ?? '9999').localeCompare(b.dueSortKey ?? '9999')
      || a.id.localeCompare(b.id);
  });

  const handleActionNavigate = (destination: string) => {
    onNavigate(destination);
  };

  const completedSales = sales.filter(
    (sale) => sale.status === 'Completed' && sale.branchId === activeBranchId,
  );
  const recordedPayments = completedSales.reduce((total, sale) => total + sale.total, 0);
  const grossSales = completedSales.reduce((total, sale) => total + sale.subtotal, 0);
  const recordedItemsSold = completedSales.reduce(
    (total, sale) => total + sale.items.reduce(
      (itemTotal, item) => itemTotal + item.quantity,
      0,
    ),
    0,
  );
  const salesWithEligibleMerchandise = completedSales.filter((sale) =>
    sale.items.some((item) => {
      const product = products.find((candidate) => candidate.id === item.productId);
      return product?.category !== 'Accessories';
    }),
  );
  const salesWithAttachments = salesWithEligibleMerchandise.filter((sale) =>
    sale.items.some((item) => {
      const product = products.find((candidate) => candidate.id === item.productId);
      return product?.category === 'Accessories';
    }),
  );
  const attachmentRate = salesWithEligibleMerchandise.length > 0
    ? (salesWithAttachments.length / salesWithEligibleMerchandise.length) * 100
    : 0;
  const shiftStartedAt = new Date('2021-12-24T09:00:00');
  const dashboardSnapshotAt = new Date('2021-12-24T13:00:00');
  const activeShiftMinutes = Math.max(
    0,
    Math.round((dashboardSnapshotAt.getTime() - shiftStartedAt.getTime()) / 60000),
  );
  const shiftActiveTime = `${Math.floor(activeShiftMinutes / 60)}h ${activeShiftMinutes % 60}m`;
  const pendingPickupOrders = branchRepairs.filter((repair) => repair.status === 'Ready');
  const heldCartCount = 2;
  const expectedByPayment = completedSales.reduce<Record<string, number>>((totals, sale) => {
    totals[sale.paymentMethod] = (totals[sale.paymentMethod] ?? 0) + sale.total;
    return totals;
  }, {});
  const reconciliationRows = [
    {
      channel: 'Card terminal',
      expected: expectedByPayment['Credit Card'] ?? 0,
      actual: activeBranchId === DEFAULT_BRANCH_ID ? 3544.7 : 0,
      note: 'Terminal settlement',
    },
    {
      channel: 'Cash drawer',
      expected: expectedByPayment.Cash ?? 0,
      actual: activeBranchId === DEFAULT_BRANCH_ID ? 600 : 0,
      note: 'Counted cash',
    },
    {
      channel: 'Digital wallet',
      expected: expectedByPayment['Digital Wallet'] ?? 0,
      actual: 0,
      note: 'Provider settlement',
    },
    {
      channel: 'Refunds',
      expected: 0,
      actual: 0,
      note: 'No refunds recorded',
    },
  ].map((row) => ({ ...row, difference: row.actual - row.expected }));
  const reconciliationDifference = reconciliationRows.reduce(
    (total, row) => total + row.difference,
    0,
  );
  const totalAbsoluteDiscrepancy = reconciliationRows.reduce(
    (total, row) => total + Math.abs(row.difference),
    0,
  );
  const discrepancyGuidance = reconciliationRows
    .filter((row) => row.difference !== 0)
    .map((row) => (
      `${row.channel} is ${row.difference < 0 ? 'short' : 'over'} by ${formatCurrency(Math.abs(row.difference))}`
    ))
    .join('; ');

  // KPI values are derived from the same recorded sales and inventory lists shown below.
  const kpiData = [
    {
      title: 'Gross Sales',
      value: formatCurrency(grossSales),
      icon: CircleDollarSign,
      tone: 'blue' as const,
      actionLabel: 'View transactions',
      destination: 'reports',
    },
    {
      title: 'Completed Transactions',
      value: String(completedSales.length),
      icon: ReceiptText,
      tone: 'teal' as const,
      actionLabel: 'View transactions',
      destination: 'reports',
    },
    {
      title: 'Attachment Rate',
      value: `${attachmentRate.toFixed(1)}%`,
      icon: BadgePercent,
      tone: 'red' as const,
      actionLabel: 'Review product mix',
      destination: 'reports',
    },
    {
      title: 'Shift Active Time',
      value: shiftActiveTime,
      icon: Clock3,
      tone: 'sky' as const,
      actionLabel: 'View staff',
      destination: 'staff',
    },
  ];
  const salesKpiData = [
    {
      title: "Today's Sales",
      value: formatCurrency(recordedPayments),
      icon: CircleDollarSign,
      tone: 'blue' as const,
      actionLabel: 'View transactions',
      destination: 'reports',
    },
    {
      title: 'Completed Transactions',
      value: String(completedSales.length),
      icon: ReceiptText,
      tone: 'teal' as const,
      actionLabel: 'View transactions',
      destination: 'reports',
    },
    {
      title: 'Low Stock Alerts',
      value: String(lowStockList.length),
      icon: AlertTriangle,
      tone: 'red' as const,
      actionLabel: 'Review inventory',
      destination: 'inventory',
    },
    {
      title: 'Items Sold',
      value: String(recordedItemsSold),
      icon: ShoppingCart,
      tone: 'sky' as const,
      actionLabel: 'Sales report',
      destination: 'reports',
    },
  ];

  const monthConfig = {
    October: { prefix: '2021-10', number: '10', label: 'Oct 18 – Oct 24, 2021' },
    November: { prefix: '2021-11', number: '11', label: 'Nov 18 – Nov 24, 2021' },
    December: { prefix: '2021-12', number: '12', label: 'Dec 18 – Dec 24, 2021' },
  } as const;
  const selectedMonth = monthConfig[salesTimeRange as keyof typeof monthConfig];
  const salesOverviewData = Array.from({ length: 7 }, (_, index) => {
    const day = 18 + index;
    const dayPrefix = `${selectedMonth.prefix}-${day}`;
    const daySales = completedSales.filter((sale) => sale.date.startsWith(dayPrefix));
    const revenue = daySales.reduce((total, sale) => total + sale.subtotal, 0);
    const profit = daySales.reduce(
      (saleProfit, sale) => saleProfit + sale.items.reduce((itemProfit, item) => {
        const product = products.find((candidate) => candidate.id === item.productId);
        const netItemRevenue = item.price * item.quantity - item.discount;
        return itemProfit + netItemRevenue - (product?.cost ?? 0) * item.quantity;
      }, 0),
      0,
    );

    return {
      date: `${selectedMonth.number}/${day}`,
      revenue: daySales.length > 0 ? Number(revenue.toFixed(2)) : null,
      profit: daySales.length > 0 ? Number(Math.max(0, profit).toFixed(2)) : null,
    };
  });

  const purchaseAllocations = [
    { name: 'iPhone', productIds: ['p1', 'p1b'], purchased: 20 },
    { name: 'MacBook', productIds: ['p3'], purchased: 15 },
    { name: 'AirPods', productIds: ['p5'], purchased: 15 },
    { name: 'Samsung', productIds: ['p2'], purchased: 30 },
    { name: 'USB-C Cable', productIds: ['p12'], purchased: 200 },
  ];
  const selectedPurchaseSales = completedSales.filter((sale) => sale.date.startsWith(
    monthConfig[purchaseTimeRange as keyof typeof monthConfig].prefix,
  ));
  const purchaseAnalyticsData = purchaseAllocations.map((item) => ({
    name: item.name,
    sold: selectedPurchaseSales.length > 0
      ? selectedPurchaseSales
      .flatMap((sale) => sale.items)
      .filter((saleItem) => item.productIds.includes(saleItem.productId))
      .reduce((total, saleItem) => total + saleItem.quantity, 0)
      : null,
    purchased: purchaseTimeRange === 'December' ? item.purchased : null,
  }));

  const paymentEntries = Object.entries(expectedByPayment);
  let allocatedPaymentPercentage = 0;
  const paymentColors: Record<string, string> = {
    'Credit Card': '#00A69E',
    Cash: '#7C9BC5',
    'Digital Wallet': '#285DE1',
  };
  const paymentDotClasses: Record<string, string> = {
    'Credit Card': 'bg-[#00A69E]',
    Cash: 'bg-[#7C9BC5]',
    'Digital Wallet': 'bg-[#285DE1]',
  };
  const paymentMethodData = paymentEntries.map(([name, amount], index) => {
    const value = index === paymentEntries.length - 1
      ? 100 - allocatedPaymentPercentage
      : Math.round((amount / recordedPayments) * 100);
    allocatedPaymentPercentage += value;
    return {
      name,
      value,
      fill: paymentColors[name] ?? '#285DE1',
      dotClass: paymentDotClasses[name] ?? 'bg-[#285DE1]',
    };
  });

  const soldProductMap = completedSales
    .flatMap((sale) => sale.items)
    .reduce<Map<string, {
      name: string;
      code: string;
      orders: number;
      attributes?: Record<string, string>;
      image?: string;
    }>>((items, item) => {
      const product = products.find((candidate) => candidate.id === item.productId);
      const current = items.get(item.productId);
      items.set(item.productId, {
        name: item.productName,
        code: product?.sku ?? item.productId,
        orders: (current?.orders ?? 0) + item.quantity,
        attributes: product?.attributes,
        image: product?.image,
      });
      return items;
    }, new Map());
  const allSoldProducts = Array.from(soldProductMap.values())
    .sort((a, b) => b.orders - a.orders);
  const topProductsList = allSoldProducts.slice(0, 5);
  const totalSoldProductCount = allSoldProducts.length;

  const recentActivityList = [
    ...completedSales.slice(-3).reverse().map((sale, index) => ({
      id: `sale-${sale.id}`,
      title: `Sale #${sale.id} completed · ${formatCurrency(sale.total)}`,
      time: index === 0 ? '5 min ago' : `${index + 1} hr ago`,
      user: sale.cashier,
      destination: 'reports',
    })),
    ...branchRepairs.slice(0, 2).map((repair) => ({
      id: `repair-${repair.id}`,
      title: `Repair ${repair.id} · ${repair.status}`,
      time: 'Today',
      user: repair.technician,
      destination: `repairs:${repair.id}`,
    })),
  ];
  const dashboardTabs: Array<{ value: DashboardTab; label: string }> = [
    { value: 'overview', label: 'Overview' },
    { value: 'sales', label: 'Sales Analytics' },
    { value: 'operations', label: 'Operations' },
  ];
  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % dashboardTabs.length;
    if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + dashboardTabs.length) % dashboardTabs.length;
    }
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = dashboardTabs.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = dashboardTabs[nextIndex];
    setActiveTab(nextTab.value);
    document.getElementById(`dashboard-tab-${nextTab.value}`)?.focus();
  };

  return (
    <div>
      <div className="text-2xl font-semibold text-[#1E1E1E]">Dashboard</div>

      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="mt-5 flex w-full gap-1 overflow-x-auto rounded-full bg-[#E8F0F8] p-1"
      >
        {dashboardTabs.map((tab, index) => (
          <Button
            key={tab.value}
            id={`dashboard-tab-${tab.value}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.value}
            aria-controls="dashboard-tabpanel"
            tabIndex={activeTab === tab.value ? 0 : -1}
            variant="ghost"
            size="sm"
            onClick={() => setActiveTab(tab.value)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            className={`h-8 rounded-full px-4 text-xs font-semibold focus-visible:ring-[#285DE1] ${
              activeTab === tab.value
                ? 'bg-white text-[#285DE1] shadow-sm hover:bg-white hover:text-[#285DE1]'
                : 'text-[#4D4D4D] hover:bg-white/60 hover:text-[#1E1E1E]'
            }`}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <div
        id="dashboard-tabpanel"
        role="tabpanel"
        aria-labelledby={`dashboard-tab-${activeTab}`}
        className="mt-5 focus:outline-none"
      >
        {activeTab === 'overview' ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {kpiData.map((kpi) => (
                <KPICard
                  key={kpi.title}
                  title={kpi.title}
                  value={kpi.value}
                  icon={kpi.icon}
                  tone={kpi.tone}
                  actionLabel={kpi.actionLabel}
                  onAction={() => onNavigate(kpi.destination)}
                />
              ))}
            </div>

            <section className="overflow-hidden rounded-[14px] border border-[#E5E5E5] bg-white">
              <div className="flex items-center gap-2 bg-[#F5F5F5] px-4 py-3">
                <div className="font-semibold text-[#285DE1]">Needs action</div>
                <Badge className="border-0 bg-white text-[#285DE1]">
                  {actionItems.length} open
                </Badge>
              </div>
              {actionItems.length > 0 ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-[760px] w-full table-fixed text-sm">
                      <colgroup>
                        <col className="w-[12%]" />
                        <col className="w-[14%]" />
                        <col className="w-[25%]" />
                        <col className="w-[32%]" />
                        <col className="w-[17%]" />
                      </colgroup>
                      <thead className="border-y border-[#E5E5E5] bg-[#FAFAFA]">
                        <tr>
                          {['Priority', 'Category', 'Issue', 'Context', 'Next Action'].map((column) => (
                            <th key={column} className="px-4 py-3 text-left text-xs font-semibold text-[#4D4D4D]">
                              {column}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E5E5]">
                        {(actionsExpanded ? actionItems : actionItems.slice(0, 4)).map((item) => {
                          const priorityStyle = item.priority === 'critical'
                            ? 'bg-[#FEE2E2] text-[#B91C1C]'
                            : item.priority === 'high'
                              ? 'bg-[#FEF3C7] text-[#92400E]'
                              : 'bg-[#E8F0F8] text-[#285DE1]';
                          const priorityLabel = item.priority === 'critical'
                            ? 'Critical'
                            : item.priority === 'high'
                              ? 'High'
                              : 'Normal';
                          const conciseContext = item.impact.split(/(?<=[.!?])\s/)[0];

                          return (
                            <tr key={item.id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3">
                                <Badge className={`border-0 ${priorityStyle}`}>{priorityLabel}</Badge>
                              </td>
                              <td className="px-4 py-3 capitalize text-[#4D4D4D]">{item.category}</td>
                              <td className="px-4 py-3">
                                <div className="truncate font-medium text-[#1E1E1E]" title={item.title}>
                                  {item.title}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="truncate text-[#4D4D4D]" title={conciseContext}>
                                  {conciseContext}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <Button
                                  variant="link"
                                  size="sm"
                                  onClick={() => handleActionNavigate(item.destination)}
                                  className="h-auto p-0 text-xs text-[#285DE1]"
                                >
                                  {item.actionLabel}
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {actionItems.length > 4 ? (
                    <div className="border-t border-[#E5E5E5] px-4 py-2.5">
                      <Button
                        variant="link"
                        size="sm"
                        onClick={() => setActionsExpanded((expanded) => !expanded)}
                        aria-expanded={actionsExpanded}
                        className="h-auto p-0 text-xs text-[#285DE1]"
                      >
                        {actionsExpanded ? 'Show less' : `Show all (${actionItems.length})`}
                      </Button>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="border-t border-[#E5E5E5] px-4 py-5 text-sm text-[#4D4D4D]">
                  No actions require attention.
                </div>
              )}
            </section>

            <section className="overflow-hidden rounded-[14px] border border-[#E5E5E5] bg-white">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 bg-[#F5F5F5] px-4 py-3">
                <div>
                  <div className="font-semibold text-[#285DE1]">Daily reconciliation</div>
                  <div className="mt-0.5 text-xs text-[#4D4D4D]">
                    Compare recorded sales with terminal and drawer totals.
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-2 text-xs font-medium">
                  <span className={totalAbsoluteDiscrepancy === 0 ? 'text-[#047857]' : 'text-[#B45309]'}>
                    Net {reconciliationDifference > 0 ? '+' : ''}{formatCurrency(reconciliationDifference)}
                  </span>
                  <span className="text-[#C7C7C7]">•</span>
                  <span className={totalAbsoluteDiscrepancy === 0 ? 'text-[#047857]' : 'text-[#B45309]'}>
                    {totalAbsoluteDiscrepancy === 0 ? 'Balanced' : 'Review differences'}
                  </span>
                </div>
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => onNavigate('reports')}
                  className="h-auto p-0 text-xs text-[#285DE1]"
                >
                  Open transaction report
                  <IconArrowRight size={14} stroke={1.75} />
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[680px] w-full text-sm">
                  <thead className="border-y border-[#E5E5E5] bg-[#FAFAFA]">
                    <tr>
                      {['Channel', 'Expected', 'Actual', 'Difference'].map((column) => (
                        <th key={column} className="px-4 py-3 text-left text-xs font-semibold text-[#4D4D4D]">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5E5]">
                    {reconciliationRows.map((row) => (
                      <tr key={row.channel}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#1E1E1E]">{row.channel}</div>
                          <div className="mt-0.5 text-xs text-[#4D4D4D]">{row.note}</div>
                        </td>
                        <td className="px-4 py-3 text-[#4D4D4D]">{formatCurrency(row.expected)}</td>
                        <td className="px-4 py-3 font-semibold text-[#1E1E1E]">{formatCurrency(row.actual)}</td>
                        <td className={`px-4 py-3 font-semibold ${row.difference === 0 ? 'text-[#00A69E]' : 'text-[#EF4444]'}`}>
                          {row.difference > 0 ? '+' : ''}{formatCurrency(row.difference)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {discrepancyGuidance ? (
                <div className="border-t border-[#E5E5E5] px-4 py-3 text-xs text-[#4D4D4D]">
                  Suggested review: {discrepancyGuidance}.
                </div>
              ) : null}
            </section>
          </div>
        ) : null}

        {activeTab === 'sales' ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {salesKpiData.map((kpi) => (
                <KPICard
                  key={kpi.title}
                  title={kpi.title}
                  value={kpi.value}
                  icon={kpi.icon}
                  tone={kpi.tone}
                  actionLabel={kpi.actionLabel}
                  onAction={() => onNavigate(kpi.destination)}
                />
              ))}
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.9fr_1fr_0.9fr]">
              <section className="rounded-[14px] bg-[#F5F5F5] p-4">
                <div className="font-semibold text-[#1E1E1E]">Payment Mix</div>
                <div className="mt-1 text-xs text-[#4D4D4D]">Transaction distribution</div>
                <div className="h-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentMethodData}
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={68}
                        paddingAngle={4}
                        dataKey="value"
                        cornerRadius={5}
                      >
                        {paymentMethodData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  {paymentMethodData.map((method) => (
                    <div key={method.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-[#4D4D4D]">
                        <span className={`h-2.5 w-2.5 rounded-full ${method.dotClass}`} />
                        {method.name}
                      </div>
                      <span className="font-semibold text-[#1E1E1E]">{method.value}%</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-[14px] bg-[#F5F5F5] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[#1E1E1E]">Top Products</div>
                    <div className="mt-1 text-xs text-[#4D4D4D]">Best sellers</div>
                  </div>
                  {totalSoldProductCount > topProductsList.length ? (
                    <Button variant="link" size="sm" onClick={() => onNavigate('products')} className="h-auto p-0 text-xs text-[#285DE1]">
                      View all
                    </Button>
                  ) : null}
                </div>
                <div className="mt-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 border-b border-[#DADADA] pb-2 text-[11px] font-semibold text-[#4D4D4D]">
                    <span>Product</span>
                    <span>Orders</span>
                  </div>
                  {topProductsList.map((product) => (
                    <div key={product.code} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-white py-3 last:border-0">
                      {product.image ? (
                        <ProductIdentity
                          name={product.name}
                          sku={product.code}
                          attributes={product.attributes}
                          image={product.image}
                          showImage
                          imageSize="sm"
                        />
                      ) : (
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#285DE1]">
                            <IconPackage size={16} stroke={1.75} />
                          </div>
                          <ProductIdentity name={product.name} sku={product.code} attributes={product.attributes} />
                        </div>
                      )}
                      <span className="font-semibold text-[#1E1E1E]">{product.orders}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-[14px] bg-[#F5F5F5] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[#1E1E1E]">Low Stock Alerts</div>
                    <div className="mt-1 text-xs text-[#4D4D4D]">Immediate attention required</div>
                  </div>
                  <Badge className="border-0 bg-[#FEE2E2] text-[#EF4444]">{lowStockList.length} items</Badge>
                </div>
                <div className="mt-4 space-y-2">
                  {lowStockList.slice(0, 5).map((item) => (
                    <Button
                      key={item.id}
                      variant="ghost"
                      onClick={() => onNavigate(`inventory:${item.rawSku}`)}
                      className="h-auto w-full justify-start rounded-[10px] bg-white p-3 text-left hover:bg-white/80"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FEECEC] text-[#EF4444]">
                        <AlertTriangle size={15} aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-[#1E1E1E]">{item.name}</div>
                        <div className="mt-0.5 truncate text-[11px] font-normal text-[#4D4D4D]">{item.sku}</div>
                      </div>
                      <div className="text-right text-xs font-semibold text-[#EF4444]">
                        {item.count}
                        <div className="text-[10px] font-normal text-[#4D4D4D]">units left</div>
                      </div>
                    </Button>
                  ))}
                </div>
              </section>
            </div>
          </div>
        ) : null}

        {activeTab === 'operations' ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <section className="rounded-[14px] bg-[#F5F5F5] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[#285DE1]">Sales Overview</div>
                    <div className="mt-1 text-xs text-[#4D4D4D]">Performance metrics</div>
                  </div>
                  <Select value={salesTimeRange} onValueChange={setSalesTimeRange}>
                    <SelectTrigger size="sm" className="w-28 bg-white text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(monthConfig).map((month) => <SelectItem key={month} value={month}>{month}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="mt-4 flex items-center gap-5 text-xs text-[#4D4D4D]">
                  <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#285DE1]" />Revenue</span>
                  <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#00A69E]" />Profit</span>
                </div>
                <div className="mt-3 h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={salesOverviewData} margin={{ top: 5, right: 8, left: -18, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DADADA" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#4D4D4D' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#4D4D4D' }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="revenue" stroke="#285DE1" strokeWidth={2.5} dot={{ r: 3, fill: '#285DE1', strokeWidth: 0 }} />
                      <Line type="monotone" dataKey="profit" stroke="#00A69E" strokeWidth={2.5} dot={{ r: 3, fill: '#00A69E', strokeWidth: 0 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="rounded-[14px] bg-[#F5F5F5] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[#1E1E1E]">Purchase</div>
                    <div className="mt-1 text-xs text-[#4D4D4D]">Highest performing items</div>
                  </div>
                  <Select value={purchaseTimeRange} onValueChange={setPurchaseTimeRange}>
                    <SelectTrigger size="sm" className="w-28 bg-white text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(monthConfig).map((month) => <SelectItem key={month} value={month}>{month}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="mt-4 flex items-center gap-5 text-xs text-[#4D4D4D]">
                  <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#285DE1]" />Sold</span>
                  <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#00A69E]" />Purchased</span>
                </div>
                <div className="mt-3 h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={purchaseAnalyticsData} margin={{ top: 5, right: 8, left: -18, bottom: 5 }} barGap={4}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DADADA" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#4D4D4D' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#4D4D4D' }} />
                      <Tooltip />
                      <Bar dataKey="sold" fill="#285DE1" radius={[5, 5, 0, 0]} maxBarSize={24} />
                      <Bar dataKey="purchased" fill="#00A69E" radius={[5, 5, 0, 0]} maxBarSize={24} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>

            <section className="rounded-[14px] bg-[#F5F5F5] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#1E1E1E]">Register & fulfillment</div>
                  <div className="mt-1 text-xs text-[#4D4D4D]">Hardware and queue readiness</div>
                </div>
                <Badge className="gap-1.5 border-0 bg-[#E6F8F6] text-[#047857]">
                  <CircleCheck size={14} aria-hidden="true" /> Register ready
                </Badge>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
                {[
                  { label: 'Card terminal', detail: 'Connected', icon: CreditCard },
                  { label: 'Receipt printer', detail: 'Ready', icon: Printer },
                  { label: 'Barcode scanner', detail: 'Connected', icon: ScanLine },
                  { label: 'Customer display', detail: 'Online', icon: MonitorCheck },
                ].map((device) => {
                  const DeviceIcon = device.icon;
                  return (
                    <div key={device.label} className="rounded-[10px] bg-white p-3">
                      <DeviceIcon size={17} className="text-[#285DE1]" aria-hidden="true" />
                      <div className="mt-3 text-xs font-semibold text-[#1E1E1E]">{device.label}</div>
                      <div className="mt-1 text-[11px] text-[#047857]">{device.detail}</div>
                    </div>
                  );
                })}
                <Button variant="ghost" onClick={() => onNavigate('repairs')} className="h-auto justify-start rounded-[10px] bg-white p-3 text-left hover:bg-white/80">
                  <ShoppingBag size={17} className="text-[#285DE1]" aria-hidden="true" />
                  <span className="ml-3">
                    <span className="block text-xs font-semibold text-[#1E1E1E]">Pending pickup</span>
                    <span className="mt-1 block text-[11px] font-normal text-[#4D4D4D]">{pendingPickupOrders.length} waiting</span>
                  </span>
                </Button>
                <Button variant="ghost" onClick={() => onNavigate('pos')} className="h-auto justify-start rounded-[10px] bg-white p-3 text-left hover:bg-white/80">
                  <PauseCircle size={17} className="text-[#B45309]" aria-hidden="true" />
                  <span className="ml-3">
                    <span className="block text-xs font-semibold text-[#1E1E1E]">Held carts</span>
                    <span className="mt-1 block text-[11px] font-normal text-[#4D4D4D]">{heldCartCount} parked</span>
                  </span>
                </Button>
              </div>
              <div className="mt-3 flex items-start gap-3 rounded-[10px] bg-[#E8F0F8] px-3 py-2.5 text-xs text-[#4D4D4D]">
                <Info size={16} className="mt-0.5 shrink-0 text-[#285DE1]" aria-hidden="true" />
                <span><strong className="text-[#1E1E1E]">System notice:</strong> Inventory sync completed at 12:45 PM. Two gaming SKUs still require verification before sale.</span>
              </div>
            </section>

            <section className="rounded-[14px] bg-[#F5F5F5] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#1E1E1E]">Recent Activity</div>
                  <div className="mt-1 text-xs text-[#4D4D4D]">Latest updates and transactions</div>
                </div>
                <Select value={activityTimeRange} onValueChange={setActivityTimeRange}>
                  <SelectTrigger size="sm" className="w-28 bg-white text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['Today', 'This Week', 'This Month'].map((range) => <SelectItem key={range} value={range}>{range}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="mt-4 space-y-2">
                {recentActivityList.map((activity) => {
                  const isRepair = activity.id.startsWith('repair');
                  const ActivityIcon = isRepair ? Wrench : ShoppingCart;
                  return (
                    <Button
                      key={activity.id}
                      variant="ghost"
                      onClick={() => onNavigate(activity.destination)}
                      className="h-auto w-full justify-start rounded-[10px] bg-white p-3 text-left hover:bg-white/80"
                    >
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] ${isRepair ? 'bg-[#E6F8F6] text-[#00A69E]' : 'bg-[#E8F0F8] text-[#285DE1]'}`}>
                        <ActivityIcon size={16} aria-hidden="true" />
                      </div>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-[#1E1E1E]">{activity.title}</span>
                        <span className="mt-1 block text-[11px] font-normal text-[#4D4D4D]">{activity.time} · {activity.user}</span>
                      </span>
                    </Button>
                  );
                })}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}
