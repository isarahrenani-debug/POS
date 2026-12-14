import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Barcode,
  Boxes,
  Building2,
  CheckCircle2,
  ChevronDown,
  CircleOff,
  Clock3,
  FileWarning,
  MapPin,
  Printer,
  RefreshCw,
  Search,
  ShoppingCart,
  Warehouse,
  X,
} from 'lucide-react';
import {
  centralWarehouse,
  DEFAULT_BRANCH_ID,
  type BranchInventory,
  type Product,
  type StockSyncStatus,
} from '../data/mockData';
import { useProductCatalog } from '../context/ProductCatalogContext';
import { useWorkingBranch } from '../context/WorkingBranchContext';
import { useInventoryOperations } from '../context/InventoryOperationsContext';
import { formatCurrency } from '../../utils/currency';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from './ui/collapsible';
import { ProductIdentity } from './ProductIdentity';
import { OperationalActionBar } from './OperationalActionBar';
import { DemoHint } from './DemoHint';

type SyncState = 'Synced' | 'Syncing' | 'Sync delayed' | 'Offline data' | 'Sync failed';
type ActionDialog = 'reserve' | 'transfer' | 'discrepancy' | 'adjust' | null;

interface InventoryPageProps {
  initialSku?: string | null;
  onNavigate?: (target: string) => void;
}

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return ['input', 'textarea', 'select'].includes(tagName) || target.isContentEditable;
};

const formatSnapshotTime = (value: string) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));

const getVariant = (product: Product) =>
  Object.values(product.attributes ?? {}).join(' · ') || product.brand;

const getBarcode = (product: Product) => product.barcode ?? `626${product.id.padStart(10, '0')}`;

const getSyncState = (status: StockSyncStatus): SyncState =>
  status === 'snapshot' ? 'Synced' : status === 'stale' ? 'Sync delayed' : 'Offline data';

const syncPresentation: Record<SyncState, { className: string; icon: typeof CheckCircle2 }> = {
  Synced: { className: 'bg-[#E5FFFE] text-[#047857]', icon: CheckCircle2 },
  Syncing: { className: 'bg-[#E9F4FC] text-[#285DE1]', icon: RefreshCw },
  'Sync delayed': { className: 'bg-[#FFFBEB] text-[#92400E]', icon: Clock3 },
  'Offline data': { className: 'bg-[#FFF1F2] text-[#BE123C]', icon: CircleOff },
  'Sync failed': { className: 'bg-[#FFF1F2] text-[#BE123C]', icon: AlertCircle },
};

const getBranchStatus = (branch: BranchInventory) => {
  if (branch.syncStatus !== 'snapshot') return branch.syncStatus === 'stale' ? 'Stale Data' : 'Offline Data';
  if (branch.available === 0) return 'Out of Stock';
  if (branch.available <= 3) return 'Low Stock';
  return 'Available';
};

const statusClassName = (status: string) => {
  if (status === 'Available' || status === 'Synced') return 'bg-[#E5FFFE] text-[#047857]';
  if (status === 'Low Stock' || status === 'Stale Data' || status === 'Sync delayed') return 'bg-[#FFFBEB] text-[#92400E]';
  if (status === 'Out of Stock' || status === 'Offline Data' || status === 'Offline data') return 'bg-[#FFF1F2] text-[#BE123C]';
  return 'bg-[#E9F4FC] text-[#285DE1]';
};

export function InventoryPage({ initialSku, onNavigate }: InventoryPageProps) {
  const { products } = useProductCatalog();
  const { activeBranch } = useWorkingBranch();
  const {
    createTransferRequest,
    getInventoryRecord: getSharedInventoryRecord,
    reserveStock,
    adjustStock,
  } = useInventoryOperations();
  const activeBranchId = activeBranch?.id ?? DEFAULT_BRANCH_ID;
  const getInventoryRecord = (sku: string) =>
    getSharedInventoryRecord(sku, activeBranchId);

  const searchTimer = useRef<number | null>(null);
  const syncTimer = useRef<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('Synced');
  const [lastSyncedAt, setLastSyncedAt] = useState('2021-12-24T12:45:00');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionDialog, setActionDialog] = useState<ActionDialog>(null);
  const [specificationsOpen, setSpecificationsOpen] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [reserveQuantity, setReserveQuantity] = useState('1');
  const [reserveNote, setReserveNote] = useState('');
  const [reservationReference, setReservationReference] = useState<string | null>(null);

  const [transferSourceId, setTransferSourceId] = useState('');
  const [transferQuantity, setTransferQuantity] = useState('1');
  const [transferReason, setTransferReason] = useState('');
  const [transferReference, setTransferReference] = useState<string | null>(null);

  const [physicalCount, setPhysicalCount] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [managerCode, setManagerCode] = useState('');
  const [actionNotes, setActionNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialSku) return;
    const product = products.find((candidate) => candidate.sku === initialSku);
    if (product) setSelectedProduct(product);
  }, [initialSku, products]);

  useEffect(() => () => {
    if (searchTimer.current) window.clearTimeout(searchTimer.current);
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchLoading(false);
      return;
    }
    setSearchLoading(true);
    if (searchTimer.current) window.clearTimeout(searchTimer.current);
    searchTimer.current = window.setTimeout(() => setSearchLoading(false), 180);
  }, [searchQuery]);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!normalizedSearch) return [];
    return products.filter((product) => {
      const searchable = [
        product.name,
        product.brand,
        product.sku,
        getBarcode(product),
        ...Object.values(product.attributes ?? {}),
      ].join(' ').toLowerCase();
      return searchable.includes(normalizedSearch);
    }).slice(0, 7);
  }, [normalizedSearch, products]);

  const selectedInventory = selectedProduct
    ? getInventoryRecord(selectedProduct.sku)
    : null;
  const selectedSyncState = selectedInventory
    ? getSyncState(selectedInventory.syncStatus)
    : syncState;
  const availableToSell = selectedInventory
    ? Math.max(
        0,
        selectedInventory.salesFloor
          + selectedInventory.sealedBackroom
          - selectedInventory.reserved
          - selectedInventory.onlinePool,
      )
    : 0;
  const selectedTransferSource = selectedInventory?.otherBranches.find(
    (branch) => branch.branchId === transferSourceId,
  );
  const transferSourceQuantity = transferSourceId === centralWarehouse.id
    ? selectedInventory?.warehouse.supply ?? 0
    : selectedTransferSource?.available ?? 0;
  const actionsDisabled = syncState === 'Syncing';
  const sensitiveActionReason = !selectedProduct
    ? 'Select a product first.'
    : selectedInventory?.syncStatus !== 'snapshot'
      ? 'A current stock snapshot is required.'
      : availableToSell <= 0
        ? 'No sellable units are available.'
        : null;

  const resetDialogState = () => {
    setFormError(null);
    setReservationReference(null);
    setTransferReference(null);
    setCustomerName('');
    setCustomerPhone('');
    setReserveQuantity('1');
    setReserveNote('');
    setTransferQuantity('1');
    setTransferReason('');
    setPhysicalCount('');
    setAdjustmentReason('');
    setManagerCode('');
    setActionNotes('');
  };

  const openAction = (
    action: Exclude<ActionDialog, null>,
    transferSourceOverride?: string,
  ) => {
    resetDialogState();
    if (action === 'transfer' && selectedInventory) {
      const preferredSource = selectedInventory.otherBranches.find(
        (branch) => branch.transferEligible && branch.syncStatus === 'snapshot' && branch.available > 0,
      );
      setTransferSourceId(
        transferSourceOverride ?? preferredSource?.branchId ?? centralWarehouse.id,
      );
    }
    setActionDialog(action);
  };

  const handleSync = () => {
    if (syncState === 'Syncing') return;
    setSyncState('Syncing');
    setFeedback('Refreshing the latest available inventory snapshot…');
    syncTimer.current = window.setTimeout(() => {
      if (selectedInventory?.syncStatus === 'offline') {
        setSyncState('Sync failed');
        setFeedback('Sync failed. The previous offline snapshot remains visible.');
        return;
      }
      setSyncState(selectedInventory?.syncStatus === 'stale' ? 'Sync delayed' : 'Synced');
      setLastSyncedAt(new Date().toISOString());
      setFeedback(
        selectedInventory?.syncStatus === 'stale'
          ? 'Sync completed with delayed branch data. Confirmation may still be required.'
          : 'Stock snapshot updated successfully.',
      );
    }, 850);
  };

  const pullToCart = () => {
    if (!selectedProduct || sensitiveActionReason) return;
    window.sessionStorage.setItem('dgland-pos-pull-sku', selectedProduct.sku);
    setFeedback(
      selectedProduct.requiresImei
        ? `${selectedProduct.name} queued for POS with Pending Configuration.`
        : `${selectedProduct.name} queued for the active cart.`,
    );
    onNavigate?.('pos');
  };

  const printLabel = () => {
    if (!selectedProduct) return;
    setFeedback(`Inventory location label queued for ${selectedProduct.sku}.`);
  };

  const submitReservation = () => {
    if (!selectedProduct || !selectedInventory) return;
    const quantity = Number(reserveQuantity);
    if (!customerName.trim() || !/^[+\d][\d\s()-]{6,}$/.test(customerPhone.trim())) {
      setFormError('Enter the customer name and a valid phone number.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > availableToSell) {
      setFormError(`Quantity must be between 1 and ${availableToSell}.`);
      return;
    }
    const reference = reserveStock(selectedProduct.sku, activeBranchId, quantity);
    setReservationReference(reference);
    setFeedback(`${quantity} unit${quantity === 1 ? '' : 's'} reserved for 24 hours · ${reference}.`);
  };

  const submitTransfer = () => {
    if (!selectedProduct || !selectedInventory || !activeBranch) return;
    const quantity = Number(transferQuantity);
    if (!transferSourceId || transferSourceId === activeBranch.id) {
      setFormError('Source and destination locations must be different.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > transferSourceQuantity) {
      setFormError(`Quantity must be between 1 and ${transferSourceQuantity}.`);
      return;
    }
    if (!transferReason.trim()) {
      setFormError('Add an operational reason for this transfer.');
      return;
    }
    if (selectedTransferSource && selectedTransferSource.syncStatus !== 'snapshot') {
      setFormError('The selected source requires stock confirmation before transfer.');
      return;
    }
    const sourceName = transferSourceId === centralWarehouse.id
      ? centralWarehouse.name
      : selectedTransferSource?.branch ?? '';
    const request = createTransferRequest({
      sku: selectedProduct.sku,
      sourceLocationId: transferSourceId,
      sourceLocationName: sourceName,
      destinationBranchId: activeBranch.id,
      destinationBranchName: activeBranch.name,
      quantity,
      reason: transferReason.trim(),
    });
    setTransferReference(request.id);
    setFeedback(`Transfer ${request.id} submitted with Pending Approval status.`);
  };

  const submitDiscrepancy = () => {
    if (!selectedProduct || !adjustmentReason.trim() || !actionNotes.trim()) {
      setFormError('Select a reason and describe the observed discrepancy.');
      return;
    }
    const reference = `DSP-${String(Date.now()).slice(-6)}`;
    setFeedback(`Discrepancy ${reference} reported without changing stock.`);
    setActionDialog(null);
  };

  const submitAdjustment = () => {
    if (!selectedProduct || !selectedInventory) return;
    const counted = Number(physicalCount);
    if (!Number.isInteger(counted) || counted < 0) {
      setFormError('Physical counted quantity must be zero or greater.');
      return;
    }
    if (!adjustmentReason.trim() || managerCode !== '2468') {
      setFormError('A reason and valid manager authorization code are required. Demo code: 2468.');
      return;
    }
    adjustStock(selectedProduct.sku, activeBranchId, counted);
    setFeedback(
      `Stock adjusted by ${counted - selectedInventory.onHand >= 0 ? '+' : ''}${counted - selectedInventory.onHand} units with manager authorization.`,
    );
    setActionDialog(null);
  };

  useEffect(() => {
    const handleShortcuts = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      if (!['F5', 'F6', 'F7', 'F8', 'F9'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'F5') handleSync();
      if (event.key === 'F6' && !sensitiveActionReason && !actionsDisabled) pullToCart();
      if (event.key === 'F7' && !sensitiveActionReason && !actionsDisabled) openAction('reserve');
      if (event.key === 'F8' && selectedProduct && !actionsDisabled) printLabel();
      if (event.key === 'F9' && selectedProduct && !actionsDisabled) openAction('adjust');
    };
    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, [
    actionsDisabled,
    availableToSell,
    selectedProduct?.sku,
    selectedInventory?.syncStatus,
    syncState,
  ]);

  const EffectiveSyncIcon = syncPresentation[syncState].icon;
  const expectedQuantity = selectedInventory?.onHand ?? 0;
  const adjustmentDifference = physicalCount === '' ? 0 : Number(physicalCount) - expectedQuantity;

  return (
    <div className="space-y-4 pb-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-2xl font-semibold text-[#1E1E1E]">Inventory & Cross-Channel Stock</div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#4D4D4D]">
            <span className="flex items-center gap-1.5">
              <MapPin size={15} aria-hidden="true" />
              {activeBranch?.name ?? 'No active branch'}
            </span>
            <span>Last synced {formatSnapshotTime(lastSyncedAt)}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={`gap-1.5 border-0 ${syncPresentation[syncState].className}`}>
            <EffectiveSyncIcon
              size={14}
              className={syncState === 'Syncing' ? 'animate-spin' : ''}
              aria-hidden="true"
            />
            {syncState}
          </Badge>
          <Button
            type="button"
            variant="outline"
            onClick={handleSync}
            disabled={syncState === 'Syncing'}
            className="gap-2"
          >
            <RefreshCw size={16} aria-hidden="true" />
            Sync Stock
            <Shortcut>F5</Shortcut>
          </Button>
        </div>
      </div>

      <section className="rounded-[16px] border border-[#E5E5E5] bg-white p-4">
        <div className="relative">
          <Search
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#808080]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setFeedback(null);
            }}
            placeholder="Search by SKU, model, product name or barcode..."
            aria-label="Search inventory by SKU, model, product name, or barcode"
            className="h-12 rounded-[10px] border-[#CFCFCF] pl-12 pr-12 text-base focus-visible:border-[#285DE1] focus-visible:ring-[#285DE1]/20"
          />
          {searchQuery ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSearchQuery('')}
              aria-label="Clear inventory search"
              className="absolute right-2 top-1/2 h-9 w-9 -translate-y-1/2"
            >
              <X size={17} aria-hidden="true" />
            </Button>
          ) : null}
        </div>

        {normalizedSearch ? (
          <div className="mt-3 overflow-hidden rounded-[10px] border border-[#E5E5E5]">
            {searchLoading ? (
              <div className="flex items-center gap-2 px-4 py-5 text-sm text-[#4D4D4D]">
                <RefreshCw size={16} className="animate-spin text-[#285DE1]" aria-hidden="true" />
                Loading inventory matches…
              </div>
            ) : searchResults.length > 0 ? (
              <div className="divide-y divide-[#E5E5E5]">
                {searchResults.map((product) => {
                  const inventory = getInventoryRecord(product.sku);
                  return (
                    <Button
                      key={product.id}
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setSelectedProduct(product);
                        setSearchQuery('');
                        setSyncState(getSyncState(inventory.syncStatus));
                        setLastSyncedAt(inventory.lastSyncedAt);
                        setFeedback(null);
                      }}
                      className="grid h-auto w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 rounded-none px-4 py-3 text-left hover:bg-[#FAFAFA]"
                    >
                      <ProductIdentity
                        name={product.name}
                        sku={product.sku}
                        attributes={product.attributes}
                        image={product.image}
                        showImage
                        imageSize="sm"
                      />
                      <span className="hidden text-right sm:block">
                        <span className="block text-sm font-semibold text-[#1E1E1E]">
                          {formatCurrency(product.price)}
                        </span>
                        <span className="block text-xs font-normal text-[#4D4D4D]">
                          {getBarcode(product)}
                        </span>
                      </span>
                      <Badge className={`border-0 ${statusClassName(getBranchStatus({
                        branchId: activeBranchId,
                        branch: activeBranch?.name ?? '',
                        onHand: inventory.onHand,
                        reserved: inventory.reserved,
                        onlinePool: inventory.onlinePool,
                        available: inventory.available,
                        lastSyncedAt: inventory.lastSyncedAt,
                        syncStatus: inventory.syncStatus,
                      }))}`}>
                        {inventory.available} sellable
                      </Badge>
                    </Button>
                  );
                })}
              </div>
            ) : (
              <div className="px-4 py-7 text-center">
                <div className="font-semibold text-[#1E1E1E]">No results</div>
                <div className="mt-1 text-sm text-[#4D4D4D]">
                  Check the SKU, model, product name, or barcode and try again.
                </div>
              </div>
            )}
          </div>
        ) : null}
      </section>

      {feedback ? (
        <div
          className={`flex items-start gap-2 rounded-[10px] border p-3 text-sm ${
            syncState === 'Sync failed'
              ? 'border-[#FECACA] bg-[#FFF8F8] text-[#BE123C]'
              : 'border-[#C7D9EC] bg-[#F7FAFD] text-[#285DE1]'
          }`}
          role="status"
        >
          {syncState === 'Sync failed'
            ? <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            : <CheckCircle2 size={17} className="mt-0.5 shrink-0" aria-hidden="true" />}
          {feedback}
        </div>
      ) : null}

      {!selectedProduct || !selectedInventory ? (
        <section className="flex min-h-80 flex-col items-center justify-center rounded-[16px] border border-dashed border-[#CFCFCF] bg-[#FAFAFA] p-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E9F4FC] text-[#285DE1]">
            <Boxes size={28} aria-hidden="true" />
          </div>
          <div className="mt-4 text-lg font-semibold text-[#1E1E1E]">No product selected</div>
          <div className="mt-1 max-w-md text-sm text-[#4D4D4D]">
            Search by SKU, model, product name, EAN, or UPC barcode to open the omnichannel stock workspace.
          </div>
        </section>
      ) : (
        <>
          <section className="rounded-[16px] border border-[#E5E5E5] bg-white p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <ProductIdentity
                name={selectedProduct.name}
                sku={selectedProduct.sku}
                attributes={selectedProduct.attributes}
                image={selectedProduct.image}
                showImage
                imageSize="md"
              />
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-4 lg:text-right">
                <IdentityValue label="Category" value={selectedProduct.category} />
                <IdentityValue label="Barcode" value={getBarcode(selectedProduct)} />
                <IdentityValue label="Retail price" value={formatCurrency(selectedProduct.price)} emphasis />
                <IdentityValue
                  label="Warranty"
                  value={selectedProduct.warranty ?? 'DGLAND base warranty eligible'}
                />
              </div>
            </div>
          </section>

          <Panel
            title="Warehouse & Delivery"
            subtitle="Central reserve and digital fulfillment"
            icon={Warehouse}
          >
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[0.8fr_0.8fr_1fr_1fr_2fr]">
              <InfoTile label="Central reserve" value={`${selectedInventory.warehouse.supply} units`} />
              <InfoTile
                label="Backorders"
                value={selectedInventory.warehouse.backorderAvailable ? 'Available' : 'Unavailable'}
              />
              <InfoTile
                label="Replenishment"
                value={selectedInventory.warehouse.nextReplenishment ?? 'Not scheduled'}
              />
              <InfoTile
                label="Dispatch"
                value={selectedInventory.warehouse.dispatchEstimate ?? 'Not confirmed'}
              />
              <div className={`rounded-[10px] p-3 text-sm ${
                selectedInventory.warehouse.homeDeliveryEligible
                  ? 'bg-[#E5FFFE] text-[#047857]'
                  : 'bg-[#FFF1F2] text-[#BE123C]'
              }`}>
                <div className="flex items-center gap-2 font-semibold">
                  {selectedInventory.warehouse.homeDeliveryEligible
                    ? <CheckCircle2 size={16} aria-hidden="true" />
                    : <CircleOff size={16} aria-hidden="true" />}
                  {selectedInventory.warehouse.homeDeliveryEligible
                    ? 'Home delivery available'
                    : 'Delivery unavailable'}
                </div>
                <div className="mt-1 text-xs">
                  {selectedInventory.warehouse.homeDeliveryEligible
                    ? `${selectedInventory.warehouse.deliveryCutoff} · ${selectedInventory.warehouse.deliveryWindow}`
                    : selectedInventory.warehouse.deliveryRestriction}
                </div>
              </div>
            </div>
          </Panel>

          {selectedInventory.syncStatus !== 'snapshot' ? (
            <div className={`flex items-start gap-2 rounded-[10px] p-3 text-sm ${
              selectedInventory.syncStatus === 'stale'
                ? 'bg-[#FFFBEB] text-[#92400E]'
                : 'bg-[#FFF1F2] text-[#BE123C]'
            }`}>
              <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                {selectedInventory.syncStatus === 'stale'
                  ? 'Stale data: recorded quantities remain visible, but stock confirmation is required before sensitive actions.'
                  : 'Offline data: availability cannot be confirmed. The last recorded snapshot remains visible.'}
              </span>
            </div>
          ) : null}

          <Panel
            title="Branch Stock Position"
            subtitle="Current branch and cross-branch availability in one view"
            icon={Building2}
          >
            <div className="overflow-x-auto rounded-[10px] border border-[#E5E5E5]">
              <table className="w-full min-w-[980px] table-fixed text-xs">
                <thead className="bg-[#F5F5F5] text-[#4D4D4D]">
                  <tr>
                    <th className="w-[20%] px-3 py-2.5 text-left font-semibold">Location</th>
                    <th className="w-[17%] px-3 py-2.5 text-left font-semibold">Sellable position</th>
                    <th className="w-[13%] px-3 py-2.5 text-left font-semibold">Reserved / BOPIS</th>
                    <th className="w-[12%] px-3 py-2.5 text-left font-semibold">Non-sellable</th>
                    <th className="w-[14%] px-3 py-2.5 text-left font-semibold">Inbound</th>
                    <th className="w-[8%] px-3 py-2.5 text-right font-semibold">Available</th>
                    <th className="w-[16%] px-3 py-2.5 text-left font-semibold">Freshness / transfer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  <tr className="bg-[#F7FAFD]">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <Badge className="border-0 bg-[#285DE1] px-2 py-0.5 text-[10px] text-white">Current</Badge>
                        <span className="font-semibold text-[#1E1E1E]">{activeBranch?.name}</span>
                      </div>
                      <div className="mt-1 text-[10px] text-[#4D4D4D]">{selectedInventory.floorLocation}</div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-[#1E1E1E]">
                        {selectedInventory.salesFloor} floor · {selectedInventory.sealedBackroom} backroom
                      </div>
                      <div className="mt-1 text-[10px] text-[#4D4D4D]">{selectedInventory.backroomLocation}</div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-[#1E1E1E]">
                        {selectedInventory.reserved + selectedInventory.onlinePool} units
                      </div>
                      <div className="mt-1 text-[10px] text-[#4D4D4D]">
                        {selectedInventory.reserved} client · {selectedInventory.onlinePool} BOPIS
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-[#1E1E1E]">
                        {selectedInventory.displayDemo + selectedInventory.damagedQuarantine} units
                      </div>
                      <div className="mt-1 text-[10px] text-[#4D4D4D]">
                        {selectedInventory.displayDemo} demo · {selectedInventory.damagedQuarantine} quarantine
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-[#1E1E1E]">{selectedInventory.inbound.quantity} units</div>
                      <div className="mt-1 text-[10px] text-[#4D4D4D]">{selectedInventory.inbound.eta}</div>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="font-mono text-xl font-bold text-[#285DE1]">{availableToSell}</div>
                    </td>
                    <td className="px-3 py-3">
                      <Badge className={`border-0 px-2 py-0.5 text-[10px] ${statusClassName(selectedSyncState)}`}>
                        {selectedSyncState}
                      </Badge>
                      <div className="mt-1 text-[10px] text-[#4D4D4D]">
                        {formatSnapshotTime(selectedInventory.lastSyncedAt)}
                      </div>
                    </td>
                  </tr>
                  {selectedInventory.otherBranches.map((branch) => {
                    const status = getBranchStatus(branch);
                    return (
                      <tr key={branch.branchId} className="bg-white">
                        <td className="px-3 py-3">
                          <div className="font-semibold text-[#1E1E1E]">{branch.branch}</div>
                          <div className="mt-1 text-[10px] text-[#4D4D4D]">{branch.city} · {branch.distance}</div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-[#1E1E1E]">{branch.onHand} physical units</div>
                          <div className="mt-1 text-[10px] text-[#4D4D4D]">{branch.location ?? 'Location not assigned'}</div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-[#1E1E1E]">{branch.reserved + branch.onlinePool} units</div>
                          <div className="mt-1 text-[10px] text-[#4D4D4D]">{branch.reserved} client · {branch.onlinePool} BOPIS</div>
                        </td>
                        <td className="px-3 py-3 text-[#808080]">Not reported</td>
                        <td className="px-3 py-3 text-[#808080]">Not reported</td>
                        <td className="px-3 py-3 text-right">
                          <div className="font-mono text-lg font-bold text-[#1E1E1E]">{branch.available}</div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <Badge className={`border-0 px-2 py-0.5 text-[10px] ${statusClassName(status)}`}>
                                {status}
                              </Badge>
                              <div className="mt-1 text-[10px] text-[#4D4D4D]">
                                {formatSnapshotTime(branch.lastSyncedAt)}
                              </div>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={!branch.transferEligible || branch.available === 0}
                              onClick={() => openAction('transfer', branch.branchId)}
                              className="h-7 px-2 text-[10px]"
                            >
                              Transfer
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-2 text-xs text-[#4D4D4D]">
              The current branch includes operational zones. Other branches show their latest consolidated physical snapshot.
            </div>
          </Panel>

          <Collapsible open={specificationsOpen} onOpenChange={setSpecificationsOpen}>
            <section className="rounded-[16px] border border-[#E5E5E5] bg-white">
              <CollapsibleTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  className="flex h-auto w-full items-center justify-between rounded-[16px] p-4 text-left hover:bg-[#FAFAFA]"
                >
                  <span>
                    <span className="block text-sm font-semibold text-[#1E1E1E]">Product Specifications</span>
                    <span className="mt-1 block text-xs font-normal text-[#4D4D4D]">
                      Compact customer-advice cheatsheet · {getVariant(selectedProduct)}
                    </span>
                  </span>
                  <ChevronDown
                    size={18}
                    className={`transition-transform ${specificationsOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <dl className="grid gap-x-6 gap-y-3 border-t border-[#E5E5E5] p-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(selectedProduct.specifications ?? {
                    Brand: selectedProduct.brand,
                    Variant: getVariant(selectedProduct),
                    Warranty: selectedProduct.warranty ?? 'DGLAND base warranty eligible',
                    Category: selectedProduct.category,
                  }).map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-[#4D4D4D]">{label}</dt>
                      <dd className="mt-1 text-sm font-semibold text-[#1E1E1E]">{value}</dd>
                    </div>
                  ))}
                </dl>
              </CollapsibleContent>
            </section>
          </Collapsible>

          <OperationalActionBar
            status={sensitiveActionReason}
            statusTone={sensitiveActionReason ? 'warning' : 'neutral'}
          >
                <ActionButton
                  shortcut="F6"
                  label="Pull to Active Cart"
                  icon={ShoppingCart}
                  onClick={pullToCart}
                  disabled={Boolean(sensitiveActionReason) || actionsDisabled}
                  primary
                />
                <ActionButton
                  shortcut="F7"
                  label="Reserve for Customer"
                  icon={Clock3}
                  onClick={() => openAction('reserve')}
                  disabled={Boolean(sensitiveActionReason) || actionsDisabled}
                />
                <ActionButton
                  label="Request Transfer"
                  icon={ArrowRightLeft}
                  onClick={() => openAction('transfer')}
                  disabled={!selectedProduct || actionsDisabled}
                />
                <ActionButton
                  shortcut="F8"
                  label="Print Label"
                  icon={Printer}
                  onClick={printLabel}
                  disabled={!selectedProduct || actionsDisabled}
                />
                <ActionButton
                  label="Report Discrepancy"
                  icon={FileWarning}
                  onClick={() => openAction('discrepancy')}
                  disabled={!selectedProduct || actionsDisabled}
                />
                <ActionButton
                  shortcut="F9"
                  label="Adjust Stock"
                  icon={Boxes}
                  onClick={() => openAction('adjust')}
                  disabled={!selectedProduct || actionsDisabled}
                />
          </OperationalActionBar>
        </>
      )}

      <Dialog
        open={Boolean(actionDialog)}
        onOpenChange={(open) => {
          if (!open) setActionDialog(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto border-[#E5E5E5] bg-white sm:max-w-xl">
          {actionDialog === 'reserve' ? (
            <>
              <DialogHeader>
                <DialogTitle>Reserve for Customer</DialogTitle>
                <DialogDescription>Create a 24-hour hold at {activeBranch?.name}.</DialogDescription>
              </DialogHeader>
              {reservationReference ? (
                <ConfirmationState
                  title="Reservation confirmed"
                  detail={`Reference ${reservationReference} · Hold expires in 24 hours.`}
                  onDone={() => setActionDialog(null)}
                />
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Customer name" id="reserve-customer">
                      <Input id="reserve-customer" value={customerName} onChange={(event) => setCustomerName(event.target.value)} />
                    </Field>
                    <Field label="Phone number" id="reserve-phone">
                      <Input id="reserve-phone" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} />
                    </Field>
                    <Field label="Quantity" id="reserve-quantity">
                      <Input id="reserve-quantity" type="number" min="1" max={availableToSell} value={reserveQuantity} onChange={(event) => setReserveQuantity(event.target.value)} />
                    </Field>
                    <Field label="Hold duration" id="reserve-duration">
                      <Input id="reserve-duration" value="24 hours" disabled />
                    </Field>
                  </div>
                  <Field label="Optional note" id="reserve-note">
                    <Textarea id="reserve-note" value={reserveNote} onChange={(event) => setReserveNote(event.target.value)} className="min-h-20" />
                  </Field>
                  <DialogActions error={formError} onCancel={() => setActionDialog(null)} onSubmit={submitReservation} submitLabel="Confirm reservation" />
                </>
              )}
            </>
          ) : null}

          {actionDialog === 'transfer' ? (
            <>
              <DialogHeader>
                <DialogTitle>Request Inter-Store Transfer</DialogTitle>
                <DialogDescription>Requests are submitted with Pending Approval status.</DialogDescription>
              </DialogHeader>
              {transferReference ? (
                <ConfirmationState
                  title="Transfer request submitted"
                  detail={`${transferReference} · Estimated handling time 1–2 business days.`}
                  onDone={() => setActionDialog(null)}
                />
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="transfer-source">Source branch</Label>
                      <Select value={transferSourceId} onValueChange={setTransferSourceId}>
                        <SelectTrigger id="transfer-source" className="mt-2">
                          <SelectValue placeholder="Select source" />
                        </SelectTrigger>
                        <SelectContent>
                          {selectedInventory?.otherBranches.map((branch) => (
                            <SelectItem key={branch.branchId} value={branch.branchId}>
                              {branch.branch} · {branch.available} available
                            </SelectItem>
                          ))}
                          <SelectItem value={centralWarehouse.id}>
                            {centralWarehouse.name} · {selectedInventory?.warehouse.supply ?? 0} available
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Field label="Destination branch" id="transfer-destination">
                      <Input id="transfer-destination" value={activeBranch?.name ?? ''} disabled />
                    </Field>
                    <Field label="Quantity" id="transfer-quantity">
                      <Input id="transfer-quantity" type="number" min="1" max={transferSourceQuantity} value={transferQuantity} onChange={(event) => setTransferQuantity(event.target.value)} />
                    </Field>
                    <Field label="Requested by" id="transfer-requester">
                      <Input id="transfer-requester" value="Ali Rezaei · Store Manager" disabled />
                    </Field>
                  </div>
                  <Field label="Reason" id="transfer-reason">
                    <Textarea id="transfer-reason" value={transferReason} onChange={(event) => setTransferReason(event.target.value)} className="min-h-20" />
                  </Field>
                  <div className="rounded-[10px] bg-[#F5F5F5] p-3 text-xs text-[#4D4D4D]">
                    Estimated transfer time: 1–2 business days · {transferSourceQuantity} units currently available at source.
                  </div>
                  <DialogActions error={formError} onCancel={() => setActionDialog(null)} onSubmit={submitTransfer} submitLabel="Submit transfer request" />
                </>
              )}
            </>
          ) : null}

          {actionDialog === 'discrepancy' ? (
            <>
              <DialogHeader>
                <DialogTitle>Report Inventory Discrepancy</DialogTitle>
                <DialogDescription>This creates an audit report without changing stock quantities.</DialogDescription>
              </DialogHeader>
              <Field label="Discrepancy type" id="discrepancy-reason">
                <Select value={adjustmentReason} onValueChange={setAdjustmentReason}>
                  <SelectTrigger id="discrepancy-reason" className="mt-2">
                    <SelectValue placeholder="Select a reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="count-mismatch">Physical count mismatch</SelectItem>
                    <SelectItem value="location-error">Incorrect stock location</SelectItem>
                    <SelectItem value="damage">Unrecorded damage</SelectItem>
                    <SelectItem value="reservation">Reservation mismatch</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Observation and evidence" id="discrepancy-notes">
                <Textarea id="discrepancy-notes" value={actionNotes} onChange={(event) => setActionNotes(event.target.value)} className="min-h-24" />
              </Field>
              <DialogActions error={formError} onCancel={() => setActionDialog(null)} onSubmit={submitDiscrepancy} submitLabel="Submit report" />
            </>
          ) : null}

          {actionDialog === 'adjust' ? (
            <>
              <DialogHeader>
                <DialogTitle>Adjust Stock</DialogTitle>
                <DialogDescription>Manager authorization is required before changing recorded inventory.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-3 gap-3 rounded-[12px] bg-[#F5F5F5] p-4">
                <InfoTile label="Recorded" value={`${expectedQuantity}`} />
                <div>
                  <Label htmlFor="physical-count" className="text-xs text-[#4D4D4D]">Physical count</Label>
                  <Input id="physical-count" type="number" min="0" value={physicalCount} onChange={(event) => setPhysicalCount(event.target.value)} className="mt-1 bg-white" />
                </div>
                <InfoTile label="Difference" value={`${adjustmentDifference > 0 ? '+' : ''}${adjustmentDifference}`} />
              </div>
              <Field label="Adjustment reason" id="adjustment-reason">
                <Select value={adjustmentReason} onValueChange={setAdjustmentReason}>
                  <SelectTrigger id="adjustment-reason" className="mt-2">
                    <SelectValue placeholder="Select a reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cycle-count">Cycle count correction</SelectItem>
                    <SelectItem value="damage">Damage or quarantine correction</SelectItem>
                    <SelectItem value="receiving">Receiving variance</SelectItem>
                    <SelectItem value="reservation">Reservation correction</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Manager authorization code" id="manager-code">
                <Input id="manager-code" type="password" inputMode="numeric" value={managerCode} onChange={(event) => setManagerCode(event.target.value)} placeholder="Enter manager code" />
                <DemoHint label="Manager authorization code" value="2468" className="mt-2" />
              </Field>
              <Field label="Notes" id="adjustment-notes">
                <Textarea id="adjustment-notes" value={actionNotes} onChange={(event) => setActionNotes(event.target.value)} className="min-h-20" />
              </Field>
              <DialogActions error={formError} onCancel={() => setActionDialog(null)} onSubmit={submitAdjustment} submitLabel="Authorize adjustment" />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Shortcut({ children }: { children: string }) {
  return (
    <span className="rounded-[5px] border border-current/20 bg-white/20 px-1.5 py-0.5 font-mono text-[10px]">
      {children}
    </span>
  );
}

function IdentityValue({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div>
      <div className="text-xs text-[#4D4D4D]">{label}</div>
      <div className={`mt-1 text-sm font-semibold ${emphasis ? 'text-[#285DE1]' : 'text-[#1E1E1E]'}`}>
        {value}
      </div>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: typeof Boxes;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[16px] border border-[#E5E5E5] bg-white p-4">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#E9F4FC] text-[#285DE1]">
          <Icon size={18} aria-hidden="true" />
        </span>
        <div>
          <div className="font-semibold text-[#1E1E1E]">{title}</div>
          <div className="mt-0.5 text-xs text-[#4D4D4D]">{subtitle}</div>
        </div>
      </div>
      {children}
    </section>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[9px] bg-[#F5F5F5] p-3">
      <div className="text-xs text-[#4D4D4D]">{label}</div>
      <div className="mt-1 text-sm font-semibold text-[#1E1E1E]">{value}</div>
    </div>
  );
}

function ActionButton({
  shortcut,
  label,
  icon: Icon,
  onClick,
  disabled,
  primary = false,
}: {
  shortcut?: string;
  label: string;
  icon: typeof Boxes;
  onClick: () => void;
  disabled: boolean;
  primary?: boolean;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={primary ? 'default' : 'outline'}
      onClick={onClick}
      disabled={disabled}
      title={disabled ? 'This action is not currently available.' : undefined}
      className={primary ? 'gap-2 bg-[#285DE1] text-white hover:bg-[#1F4FC5]' : 'gap-2'}
    >
      <Icon size={15} aria-hidden="true" />
      {label}
      {shortcut ? <Shortcut>{shortcut}</Shortcut> : null}
    </Button>
  );
}

function Field({
  label,
  id,
  children,
}: {
  label: string;
  id: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function DialogActions({
  error,
  onCancel,
  onSubmit,
  submitLabel,
}: {
  error: string | null;
  onCancel: () => void;
  onSubmit: () => void;
  submitLabel: string;
}) {
  return (
    <>
      {error ? (
        <div className="rounded-[10px] border border-[#FECACA] bg-[#FFF8F8] p-3 text-sm text-[#BE123C]" role="alert">
          {error}
        </div>
      ) : null}
      <div className="flex justify-end gap-2 border-t border-[#E5E5E5] pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="button" onClick={onSubmit} className="bg-[#285DE1] text-white hover:bg-[#1F4FC5]">
          {submitLabel}
        </Button>
      </div>
    </>
  );
}

function ConfirmationState({
  title,
  detail,
  onDone,
}: {
  title: string;
  detail: string;
  onDone: () => void;
}) {
  return (
    <div className="py-6 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E5FFFE] text-[#00A69E]">
        <CheckCircle2 size={24} aria-hidden="true" />
      </div>
      <div className="mt-4 text-lg font-semibold text-[#1E1E1E]">{title}</div>
      <div className="mt-1 text-sm text-[#4D4D4D]">{detail}</div>
      <Button type="button" onClick={onDone} className="mt-5 bg-[#285DE1] text-white hover:bg-[#1F4FC5]">
        Done
      </Button>
    </div>
  );
}
