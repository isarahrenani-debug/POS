import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleUserRound,
  CreditCard,
  Minus,
  PackageCheck,
  Plus,
  Printer,
  ScanBarcode,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  IconPackage,
} from '@tabler/icons-react';
import {
  customers,
  DEFAULT_BRANCH_ID,
  sales,
  type Product,
} from '../data/mockData';
import { useProductCatalog } from '../context/ProductCatalogContext';
import { useWorkingBranch } from '../context/WorkingBranchContext';
import { useInventoryOperations } from '../context/InventoryOperationsContext';
import { formatCurrency } from '../../utils/currency';
import { DEMO_MANAGER_NAME, DEMO_MANAGER_PIN } from '../../utils/managerAuthorization';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from './ui/sheet';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { ProductIdentity } from './ProductIdentity';
import { DemoHint } from './DemoHint';
import { ImageWithFallback } from './figma/ImageWithFallback';

type ValidationStatus = 'not-required' | 'pending' | 'validating' | 'validated';
type ServiceDecision = 'protection' | 'accessory' | 'declined' | null;
type PaymentState = 'idle' | 'sending' | 'success';
type AttachmentType = 'protection' | 'accessory';

interface CartAttachment {
  type: AttachmentType;
  label: string;
  price: number;
}

interface CartItem {
  cartKey: string;
  productId: string;
  productName: string;
  sku: string;
  image: string;
  price: number;
  quantity: number;
  discount: number;
  attributes?: Record<string, string>;
  requiresSerial: boolean;
  validationStatus: ValidationStatus;
  serial?: string;
  validationError?: string;
  serviceDecision: ServiceDecision;
  attachment?: CartAttachment;
}

const TAX_RATE = 0.1;
const getDemoBarcode = (sku: string) => {
  const hash = [...sku].reduce(
    (total, character) => (total * 31 + character.charCodeAt(0)) % 10_000_000_000,
    0,
  );
  return `626${String(hash).padStart(10, '0')}`;
};

const requiresSerialValidation = (product: Product) =>
  Boolean(product.requiresImei)
  || ['Smartphones', 'Laptops', 'Gaming'].includes(product.category);

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return ['input', 'textarea', 'select'].includes(tagName) || target.isContentEditable;
};

export function POSPage() {
  const { products } = useProductCatalog();
  const { activeBranch, setBranchSwitchBlocked } = useWorkingBranch();
  const { getInventoryRecord: getSharedInventoryRecord } = useInventoryOperations();
  const getInventoryRecord = (sku: string) =>
    getSharedInventoryRecord(sku, activeBranch?.id ?? DEFAULT_BRANCH_ID);

  const scanInputRef = useRef<HTMLInputElement>(null);
  const serialInputRef = useRef<HTMLInputElement>(null);
  const lineSequence = useRef(0);
  const paymentTimer = useRef<number | null>(null);
  const validationTimer = useRef<number | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [serialInputs, setSerialInputs] = useState<Record<string, string>>({});
  const [selectedStockProduct, setSelectedStockProduct] = useState<Product | null>(null);
  const [expandedStockBranchId, setExpandedStockBranchId] = useState<string | null>(null);
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const [confirmedStaleItems, setConfirmedStaleItems] = useState<string[]>([]);
  const [paymentState, setPaymentState] = useState<PaymentState>('idle');
  const [receiptStatus, setReceiptStatus] = useState('Receipt queued for automatic printing');
  const [customerIndex, setCustomerIndex] = useState(0);

  const [discountApprovalOpen, setDiscountApprovalOpen] = useState(false);
  const [managerPin, setManagerPin] = useState('');
  const [managerApprovalError, setManagerApprovalError] = useState<string | null>(null);
  const [approvedDiscountAmount, setApprovedDiscountAmount] = useState<number | null>(null);
  const [discountApprover, setDiscountApprover] = useState<string | null>(null);

  const selectedCustomer = customers[customerIndex % customers.length];
  const accessoryProduct = products.find((product) => product.sku === 'USBC-2M-BLK')
    ?? products.find((product) => product.category === 'Accessories');

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredProducts = useMemo(() => {
    if (!normalizedSearch) return [];
    return products
      .filter((product) =>
        product.name.toLowerCase().includes(normalizedSearch)
        || product.sku.toLowerCase().includes(normalizedSearch)
        || getDemoBarcode(product.sku).includes(normalizedSearch),
      )
      .slice(0, 6);
  }, [normalizedSearch, products]);

  const quickAddProducts = useMemo(() => {
    const preferredSkus = ['USBC-2M-BLK', 'APP-GEN1-WHT', 'SNYWH1000XM4-BLK', 'IPAD-AIR4-256-BLU'];
    return preferredSkus
      .map((sku) => products.find((product) => product.sku === sku))
      .filter((product): product is Product => Boolean(product));
  }, [products]);

  const merchandiseTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity * (item.discount / 100),
    0,
  );
  const protectionTotal = cart.reduce(
    (sum, item) => sum + (item.attachment?.type === 'protection' ? item.attachment.price : 0),
    0,
  );
  const accessoriesTotal = cart.reduce(
    (sum, item) => sum + (item.attachment?.type === 'accessory' ? item.attachment.price : 0),
    0,
  );
  const subtotal = merchandiseTotal + protectionTotal + accessoriesTotal - discountTotal;
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;
  const totalItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const serializedItemCount = cart.filter((item) => item.requiresSerial).length;
  const attachedProtection = cart.find((item) => item.attachment?.type === 'protection')?.attachment;

  const pendingItems = cart.filter(
    (item) => item.requiresSerial
      && (item.validationStatus !== 'validated' || item.serviceDecision === null),
  );
  const selectedPendingItem = pendingItems.find((item) => item.cartKey === selectedItemId)
    ?? pendingItems[0]
    ?? null;
  const unconfirmedStaleItems = cart.filter(
    (item) => getInventoryRecord(item.sku).syncStatus === 'stale'
      && !confirmedStaleItems.includes(item.cartKey),
  );
  const hasPendingDiscountApproval = discountTotal > 0 && approvedDiscountAmount !== discountTotal;
  const paymentBlockerCount = pendingItems.length
    + unconfirmedStaleItems.length
    + (hasPendingDiscountApproval ? 1 : 0);
  const readyToPay = cart.length > 0 && paymentBlockerCount === 0 && paymentState === 'idle';
  const interactionsLocked = paymentState !== 'idle';

  useEffect(() => {
    setBranchSwitchBlocked(
      cart.length > 0 && paymentState !== 'success',
      'Complete or clear the unfinished sale before logging out.',
    );
    return () => setBranchSwitchBlocked(false);
  }, [cart.length, paymentState, setBranchSwitchBlocked]);

  useEffect(() => {
    if (selectedPendingItem) {
      setSelectedItemId(selectedPendingItem.cartKey);
      serialInputRef.current?.focus();
    } else if (cart.length === 0 && paymentState === 'idle') {
      scanInputRef.current?.focus();
    }
  }, [selectedPendingItem?.cartKey, cart.length, paymentState]);

  useEffect(() => () => {
    if (paymentTimer.current) window.clearTimeout(paymentTimer.current);
    if (validationTimer.current) window.clearTimeout(validationTimer.current);
  }, []);

  const focusScanner = () => {
    window.setTimeout(() => scanInputRef.current?.focus(), 0);
  };

  const addProductToCart = (product: Product) => {
    if (interactionsLocked) return;
    const inventory = getInventoryRecord(product.sku);
    const existingQuantity = cart
      .filter((item) => item.sku === product.sku)
      .reduce((sum, item) => sum + item.quantity, 0);

    if (inventory.available <= existingQuantity) {
      setCartNotice('No additional sellable units are available at the active branch.');
      return;
    }
    if (inventory.syncStatus === 'offline') {
      setCartNotice('Availability is offline. Review branch stock before adding this product.');
      setSelectedStockProduct(product);
      return;
    }

    const requiresSerial = requiresSerialValidation(product);
    if (!requiresSerial) {
      const existingItem = cart.find(
        (item) => item.sku === product.sku && !item.requiresSerial,
      );
      if (existingItem) {
        setCart((current) => current.map((item) =>
          item.cartKey === existingItem.cartKey
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        ));
        setSelectedItemId(existingItem.cartKey);
        if (existingItem.discount > 0) {
          setApprovedDiscountAmount(null);
          setDiscountApprover(null);
        }
      } else {
        const newItem: CartItem = {
          cartKey: product.sku,
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          image: product.image,
          price: product.price,
          quantity: 1,
          discount: 0,
          attributes: product.attributes,
          requiresSerial: false,
          validationStatus: 'not-required',
          serviceDecision: 'declined',
        };
        setCart((current) => [...current, newItem]);
        setSelectedItemId(newItem.cartKey);
      }
      setSearchQuery('');
      setCartNotice(null);
      focusScanner();
      return;
    }

    lineSequence.current += 1;
    const cartKey = `${product.sku}-${lineSequence.current}`;
    const pendingItem: CartItem = {
      cartKey,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      image: product.image,
      price: product.price,
      quantity: 1,
      discount: 0,
      attributes: product.attributes,
      requiresSerial: true,
      validationStatus: 'pending',
      serviceDecision: null,
    };
    setCart((current) => [...current, pendingItem]);
    setSelectedItemId(cartKey);
    setSearchQuery('');
    setCartNotice(null);
  };

  useEffect(() => {
    const queuedSku = window.sessionStorage.getItem('dgland-pos-pull-sku');
    if (!queuedSku) return;
    window.sessionStorage.removeItem('dgland-pos-pull-sku');
    const queuedProduct = products.find((product) => product.sku === queuedSku);
    if (queuedProduct) addProductToCart(queuedProduct);
  }, []);

  const handleSearchSubmit = () => {
    const exactProduct = products.find((product) =>
      product.sku.toLowerCase() === normalizedSearch
      || getDemoBarcode(product.sku) === normalizedSearch,
    );
    if (exactProduct) {
      addProductToCart(exactProduct);
    } else if (filteredProducts.length === 1) {
      addProductToCart(filteredProducts[0]);
    } else {
      setCartNotice('No exact SKU or barcode match. Select a product from the results.');
    }
  };

  const handleDemoBarcodeScan = () => {
    const demoProduct = products.find((product) => product.sku === 'SGS21-256-GRY') ?? products[0];
    if (!demoProduct) return;
    setSearchQuery(getDemoBarcode(demoProduct.sku));
    addProductToCart(demoProduct);
  };

  const updateCartItem = (cartKey: string, updates: Partial<CartItem>) => {
    setCart((current) => current.map((item) =>
      item.cartKey === cartKey ? { ...item, ...updates } : item,
    ));
  };

  const removeFromCart = (cartKey: string) => {
    setCart((current) => current.filter((item) => item.cartKey !== cartKey));
    setConfirmedStaleItems((current) => current.filter((key) => key !== cartKey));
    setSerialInputs((current) => {
      const next = { ...current };
      delete next[cartKey];
      return next;
    });
    setApprovedDiscountAmount(null);
    setDiscountApprover(null);
    if (selectedItemId === cartKey) setSelectedItemId(null);
  };

  const changeQuantity = (item: CartItem, delta: number) => {
    if (item.requiresSerial || interactionsLocked) return;
    const inventory = getInventoryRecord(item.sku);
    const nextQuantity = Math.max(1, Math.min(inventory.available, item.quantity + delta));
    updateCartItem(item.cartKey, { quantity: nextQuantity });
    if (item.discount > 0) {
      setApprovedDiscountAmount(null);
      setDiscountApprover(null);
    }
  };

  const changeDiscount = (item: CartItem, delta: number) => {
    if (interactionsLocked) return;
    const nextDiscount = Math.max(0, Math.min(30, item.discount + delta));
    updateCartItem(item.cartKey, { discount: nextDiscount });
    setApprovedDiscountAmount(null);
    setDiscountApprover(null);
  };

  const chooseService = (item: CartItem, decision: Exclude<ServiceDecision, null>) => {
    if (interactionsLocked) return;
    const protectionPrice = Number((item.price * 0.12).toFixed(2));
    const attachment = decision === 'protection'
      ? { type: 'protection' as const, label: '2-Year Protection Plan', price: protectionPrice }
      : decision === 'accessory' && accessoryProduct
        ? { type: 'accessory' as const, label: accessoryProduct.name, price: accessoryProduct.price }
        : undefined;
    updateCartItem(item.cartKey, { serviceDecision: decision, attachment });
  };

  const validateSerial = (item: CartItem) => {
    const normalizedValue = (serialInputs[item.cartKey] ?? '').trim().toUpperCase().replace(/\s+/g, '');
    const isImei = Boolean(products.find((product) => product.sku === item.sku)?.requiresImei);

    if (!normalizedValue || normalizedValue.length < 8) {
      updateCartItem(item.cartKey, {
        validationStatus: 'pending',
        validationError: 'Enter at least 8 alphanumeric characters.',
      });
      return;
    }
    if (!/^[A-Z0-9]+$/.test(normalizedValue)) {
      updateCartItem(item.cartKey, {
        validationStatus: 'pending',
        validationError: 'Use letters and numbers only.',
      });
      return;
    }
    if (isImei && !/^\d{15}$/.test(normalizedValue)) {
      updateCartItem(item.cartKey, {
        validationStatus: 'pending',
        validationError: 'IMEI must contain exactly 15 digits.',
      });
      return;
    }

    updateCartItem(item.cartKey, { validationStatus: 'validating', validationError: undefined });
    validationTimer.current = window.setTimeout(() => {
      const inventory = getInventoryRecord(item.sku);
      const duplicate = cart.some(
        (candidate) => candidate.cartKey !== item.cartKey && candidate.serial === normalizedValue,
      );
      const imeiUnit = isImei
        ? inventory.imeiUnits?.find((candidate) => candidate.imei === normalizedValue)
        : null;
      const error = duplicate
        ? 'This serial or IMEI is already attached to another cart item.'
        : isImei && !imeiUnit
          ? 'IMEI does not match the selected SKU.'
          : isImei && imeiUnit?.status !== 'available'
            ? 'This IMEI is reserved or already sold.'
            : null;

      if (error) {
        updateCartItem(item.cartKey, { validationStatus: 'pending', validationError: error });
        return;
      }
      updateCartItem(item.cartKey, {
        validationStatus: 'validated',
        serial: normalizedValue,
        validationError: undefined,
      });
    }, 650);
  };

  const requestDiscountApproval = () => {
    setManagerPin('');
    setManagerApprovalError(null);
    setDiscountApprovalOpen(true);
  };

  const approveDiscount = () => {
    if (managerPin !== DEMO_MANAGER_PIN) {
      setManagerApprovalError('Incorrect manager PIN. Ask an authorized manager to try again.');
      return;
    }
    setApprovedDiscountAmount(discountTotal);
    setDiscountApprover(DEMO_MANAGER_NAME);
    setDiscountApprovalOpen(false);
    setManagerApprovalError(null);
  };

  const startPayment = () => {
    if (!readyToPay) return;
    setPaymentState('sending');
    setCartNotice(null);
    paymentTimer.current = window.setTimeout(() => {
      setPaymentState('success');
      setReceiptStatus('Receipt queued for automatic printing');
    }, 1200);
  };

  const startNewSale = () => {
    setCart([]);
    setSelectedItemId(null);
    setSerialInputs({});
    setConfirmedStaleItems([]);
    setApprovedDiscountAmount(null);
    setDiscountApprover(null);
    setPaymentState('idle');
    setReceiptStatus('Receipt queued for automatic printing');
    setCartNotice(null);
    setSearchQuery('');
    focusScanner();
  };

  useEffect(() => {
    const handleLocalShortcuts = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      if (selectedPendingItem && ['F5', 'F6', 'F7'].includes(event.key)) {
        event.preventDefault();
        if (event.key === 'F5') chooseService(selectedPendingItem, 'protection');
        if (event.key === 'F6') chooseService(selectedPendingItem, 'accessory');
        if (event.key === 'F7') chooseService(selectedPendingItem, 'declined');
        return;
      }
      if ((event.code === 'Space' || event.key === ' ') && readyToPay) {
        event.preventDefault();
        startPayment();
      }
    };
    window.addEventListener('keydown', handleLocalShortcuts);
    return () => window.removeEventListener('keydown', handleLocalShortcuts);
  }, [readyToPay, selectedPendingItem?.cartKey, cart, accessoryProduct, interactionsLocked]);

  const clearCart = () => {
    if (interactionsLocked) return;
    setCart([]);
    setSelectedItemId(null);
    setSerialInputs({});
    setConfirmedStaleItems([]);
    setApprovedDiscountAmount(null);
    setDiscountApprover(null);
    setCartNotice(null);
    focusScanner();
  };

  const selectedStockInventory = selectedStockProduct
    ? getInventoryRecord(selectedStockProduct.sku)
    : null;
  const selectedProductForPending = selectedPendingItem
    ? products.find((product) => product.id === selectedPendingItem.productId)
    : null;
  const demoSerial = selectedPendingItem && selectedProductForPending?.requiresImei
    ? getInventoryRecord(selectedPendingItem.sku).imeiUnits?.find((unit) => unit.status === 'available')?.imei
    : selectedPendingItem
      ? `${selectedPendingItem.sku.replace(/[^A-Z0-9]/gi, '').slice(0, 10)}A1`
      : null;

  const paymentLockMessage = cart.length === 0
    ? 'Awaiting items'
    : pendingItems.length > 0
      ? `Locked: Resolve Item ${cart.findIndex((item) => item.cartKey === pendingItems[0].cartKey) + 1}`
      : unconfirmedStaleItems.length > 0
        ? 'Locked: Confirm physical stock'
        : hasPendingDiscountApproval
          ? 'Locked: Manager approval required'
          : 'Ready for card terminal';

  const formatSnapshotTime = (value: string) =>
    new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(value));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-2xl font-semibold text-[#1E1E1E]">New Sale</div>
          <div className="mt-1 text-sm text-[#4D4D4D]">
            Scan & Operation Center · {activeBranch?.name}
          </div>
        </div>
        <Badge className="gap-2 border-0 bg-[#E5FFFE] px-3 py-1.5 text-[#047857]">
          <CheckCircle2 size={15} aria-hidden="true" />
          Register online
        </Badge>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_430px]">
        <section className="flex min-h-[720px] flex-col overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white">
          <div className="border-b border-[#E5E5E5] p-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#808080]" />
              <Input
                ref={scanInputRef}
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setCartNotice(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleSearchSubmit();
                  }
                }}
                placeholder="Scan barcode or search SKU / model"
                aria-label="Scan barcode or search product"
                disabled={interactionsLocked}
                className="h-14 rounded-[12px] border-[#CFCFCF] pl-12 pr-36 text-base focus-visible:border-[#285DE1] focus-visible:ring-[#285DE1]/20"
              />
              <Button
                type="button"
                variant="ghost"
                onClick={handleDemoBarcodeScan}
                disabled={interactionsLocked}
                className="absolute right-2 top-1/2 h-10 -translate-y-1/2 gap-2 bg-[#FC4646] text-white hover:bg-[#DC2626] hover:text-white"
              >
                <ScanBarcode size={18} aria-hidden="true" />
                Demo scan
              </Button>
            </div>

            {normalizedSearch ? (
              <div className="mt-3 grid max-h-52 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((product) => {
                  const inventory = getInventoryRecord(product.sku);
                  return (
                    <Button
                      key={product.id}
                      type="button"
                      variant="ghost"
                      onClick={() => addProductToCart(product)}
                      disabled={inventory.available === 0 || inventory.syncStatus === 'offline'}
                      className="h-auto justify-start gap-3 rounded-[10px] border border-[#E5E5E5] p-2 text-left hover:bg-[#F5F5F5]"
                    >
                      <ImageWithFallback
                        src={product.image}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-[8px] object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-[#1E1E1E]">{product.name}</span>
                        <span className="mt-1 block truncate text-xs font-normal text-[#4D4D4D]">{product.sku}</span>
                        <span className="mt-1 block text-xs font-semibold text-[#285DE1]">{formatCurrency(product.price)}</span>
                      </span>
                    </Button>
                  );
                })}
                {filteredProducts.length === 0 ? (
                  <div className="col-span-full rounded-[10px] border border-dashed border-[#CFCFCF] p-4 text-center text-sm text-[#4D4D4D]">
                    No product matches this SKU, barcode, or model name.
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {cartNotice ? (
            <div className="mx-4 mt-4 flex items-start gap-2 rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] p-3 text-sm text-[#4D4D4D]">
              <AlertTriangle size={17} className="mt-0.5 shrink-0 text-[#B45309]" aria-hidden="true" />
              <span>{cartNotice}</span>
            </div>
          ) : null}

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {paymentState === 'sending' ? (
              <div className="flex h-full min-h-96 flex-col items-center justify-center rounded-[18px] bg-[#F5F5F5] p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E9F4FC] text-[#285DE1]">
                  <CreditCard size={34} aria-hidden="true" />
                </div>
                <div className="mt-5 text-xl font-semibold text-[#1E1E1E]">Sending to card terminal…</div>
                <div className="mt-2 max-w-sm text-sm text-[#4D4D4D]">
                  Keep the cart open while the terminal completes the simulated handshake.
                </div>
              </div>
            ) : paymentState === 'success' ? (
              <div className="flex h-full min-h-96 flex-col items-center justify-center rounded-[18px] bg-[#F5F5F5] p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E5FFFE] text-[#00A69E]">
                  <CheckCircle2 size={34} aria-hidden="true" />
                </div>
                <Badge className="mt-5 border-0 bg-[#E5FFFE] text-[#047857]">Complete</Badge>
                <div className="mt-3 text-2xl font-semibold text-[#1E1E1E]">PAYMENT COMPLETE</div>
                <div className="mt-2 text-sm text-[#4D4D4D]">
                  Order S{String(sales.length + 1).padStart(3, '0')} · {formatCurrency(total)} paid by card
                </div>
                <div className="mt-2 text-xs text-[#4D4D4D]">{receiptStatus}</div>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReceiptStatus('Receipt sent to printer')}
                    className="gap-2"
                  >
                    <Printer size={17} aria-hidden="true" />
                    Print Receipt
                  </Button>
                  <Button type="button" onClick={startNewSale} className="bg-[#285DE1] text-white hover:bg-[#1F4FC5]">
                    Start New Sale
                  </Button>
                </div>
              </div>
            ) : selectedPendingItem ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Badge className="border-0 bg-[#FEF3C7] text-[#92400E]">
                      Item Configuration Center · Item {cart.findIndex((item) => item.cartKey === selectedPendingItem.cartKey) + 1} of {cart.length}
                    </Badge>
                    <div className="mt-2 text-xl font-semibold text-[#1E1E1E]">
                      Target: {selectedPendingItem.productName}
                    </div>
                    <div className="mt-1 text-sm text-[#4D4D4D]">
                      Complete both steps below. The selected cart row stays highlighted while you work.
                    </div>
                  </div>
                  <Badge className="gap-1.5 border border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]">
                    <AlertTriangle size={13} aria-hidden="true" />
                    Action required
                  </Badge>
                </div>

                <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.85fr)]">
                  <div className="space-y-4 rounded-[14px] bg-[#F5F5F5] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">
                        Step 1 · Serial Number / IMEI Validation
                      </div>
                      <Badge className={`border-0 ${
                        selectedPendingItem.validationStatus === 'validated'
                          ? 'bg-[#E5FFFE] text-[#047857]'
                          : selectedPendingItem.validationStatus === 'validating'
                            ? 'bg-[#E9F4FC] text-[#285DE1]'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                      }`}>
                        {selectedPendingItem.validationStatus === 'validated'
                          ? 'Validated'
                          : selectedPendingItem.validationStatus === 'validating'
                            ? 'Validating'
                            : 'Pending'}
                      </Badge>
                    </div>
                    <ProductIdentity
                      name={selectedPendingItem.productName}
                      sku={selectedPendingItem.sku}
                      attributes={selectedPendingItem.attributes}
                      image={selectedPendingItem.image}
                      showImage
                      imageSize="lg"
                    />
                    <div>
                      <Label htmlFor="serial-input">Scan / Type Factory Serial or IMEI</Label>
                      <div className="mt-2 flex gap-2">
                        <Input
                          ref={serialInputRef}
                          id="serial-input"
                          value={serialInputs[selectedPendingItem.cartKey] ?? ''}
                          onChange={(event) => {
                            const value = event.target.value.toUpperCase();
                            setSerialInputs((current) => ({ ...current, [selectedPendingItem.cartKey]: value }));
                            updateCartItem(selectedPendingItem.cartKey, { validationError: undefined });
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault();
                              validateSerial(selectedPendingItem);
                            }
                          }}
                          disabled={selectedPendingItem.validationStatus === 'validating'}
                          placeholder={selectedProductForPending?.requiresImei ? '15-digit IMEI' : 'Factory serial number'}
                          className="h-11 font-mono uppercase"
                        />
                        <Button
                          type="button"
                          onClick={() => validateSerial(selectedPendingItem)}
                          disabled={selectedPendingItem.validationStatus === 'validating'}
                          className="bg-[#285DE1] text-white hover:bg-[#1F4FC5]"
                        >
                          {selectedPendingItem.validationStatus === 'validating' ? 'Validating…' : 'Validate'}
                        </Button>
                      </div>
                      <DemoHint label="Serial / IMEI value" value={demoSerial} className="mt-2" />
                      {selectedPendingItem.validationError ? (
                        <div className="mt-2 flex items-start gap-2 text-sm text-[#B91C1C]" role="alert">
                          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                          {selectedPendingItem.validationError}
                        </div>
                      ) : null}
                      {selectedPendingItem.validationStatus === 'validated' ? (
                        <div className="mt-2 flex items-center gap-2 text-sm font-medium text-[#047857]">
                          <CheckCircle2 size={16} aria-hidden="true" />
                          Validated · {selectedPendingItem.serial}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="rounded-[14px] border border-[#E5E5E5] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">
                        Step 2 · Value-Added Services
                      </div>
                      <Badge className={`border-0 ${
                        selectedPendingItem.serviceDecision
                          ? 'bg-[#E5FFFE] text-[#047857]'
                          : 'bg-[#FEF3C7] text-[#92400E]'
                      }`}>
                        {selectedPendingItem.serviceDecision ? 'Decision recorded' : 'Required'}
                      </Badge>
                    </div>
                    <div className="mt-3 font-semibold text-[#1E1E1E]">Choose one customer decision</div>
                    <div className="mt-1 text-sm text-[#4D4D4D]">A recorded choice is required before payment.</div>
                    <div className="mt-4 space-y-2">
                      <ServiceOption
                        active={selectedPendingItem.serviceDecision === 'protection'}
                        title="Add Protection Plan"
                        description="2-year accidental damage coverage"
                        price={Number((selectedPendingItem.price * 0.12).toFixed(2))}
                        shortcut="F5"
                        icon={ShieldCheck}
                        onClick={() => chooseService(selectedPendingItem, 'protection')}
                      />
                      <ServiceOption
                        active={selectedPendingItem.serviceDecision === 'accessory'}
                        title={`Add ${accessoryProduct?.name ?? 'Accessory'}`}
                        description="Attach the recommended accessory"
                        price={accessoryProduct?.price ?? 0}
                        shortcut="F6"
                        icon={ShoppingBag}
                        onClick={() => chooseService(selectedPendingItem, 'accessory')}
                      />
                      <ServiceOption
                        active={selectedPendingItem.serviceDecision === 'declined'}
                        title="Decline extra services"
                        description="Record the customer decision"
                        price={0}
                        shortcut="F7"
                        icon={X}
                        onClick={() => chooseService(selectedPendingItem, 'declined')}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : cart.length === 0 ? (
              <div className="flex h-full min-h-96 flex-col items-center justify-center rounded-[18px] bg-[#F5F5F5] p-8 text-center">
                <Badge className="border-0 bg-[#E9F4FC] text-[#285DE1]">System Ready</Badge>
                <div className="mt-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#E9F4FC] text-[#285DE1]">
                  <Barcode size={32} aria-hidden="true" />
                </div>
                <div className="mt-5 text-xl font-semibold tracking-wide text-[#1E1E1E]">READY TO SCAN CUSTOMER ITEMS</div>
                <div className="mt-2 max-w-lg text-sm text-[#4D4D4D]">
                  Scan a product barcode or type a SKU or model name to begin.
                </div>
                <div className="mt-7 w-full max-w-3xl">
                  <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Quick Add</div>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                    {quickAddProducts.map((product) => (
                      <Button
                        key={product.id}
                        type="button"
                        variant="outline"
                        onClick={() => addProductToCart(product)}
                        className="h-auto flex-col items-start gap-1 rounded-[10px] bg-white p-3 text-left"
                      >
                        <span className="w-full truncate text-sm font-semibold text-[#1E1E1E]">{product.name}</span>
                        <span className="text-xs font-normal text-[#4D4D4D]">{formatCurrency(product.price)}</span>
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="mt-5 flex w-full max-w-3xl items-start gap-3 rounded-[10px] border border-[#C7D9EC] bg-white p-3 text-left">
                  <CircleUserRound size={18} className="mt-0.5 shrink-0 text-[#285DE1]" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Current Shift Reminder</div>
                    <div className="mt-1 text-sm text-[#1E1E1E]">
                      Confirm the customer profile or mobile number before sending the transaction to payment.
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-96 flex-col items-center justify-center rounded-[18px] bg-[#F5F5F5] p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E5FFFE] text-[#00A69E]">
                  <PackageCheck size={32} aria-hidden="true" />
                </div>
                <Badge className="mt-5 border-0 bg-[#E5FFFE] text-[#047857]">Ready</Badge>
                <div className="mt-3 text-2xl font-semibold tracking-wide text-[#1E1E1E]">TRANSACTION VERIFIED</div>
                <div className="mt-2 max-w-lg text-sm text-[#4D4D4D]">
                  The cart is validated and ready for the next product scan or payment.
                </div>
                <div className="mt-6 grid w-full max-w-3xl grid-cols-2 gap-3 text-left md:grid-cols-4">
                  <SummaryTile label="Customer" value={selectedCustomer.name} icon={CircleUserRound} />
                  <SummaryTile label="Total items" value={`${totalItemCount} units`} icon={ShoppingBag} />
                  <SummaryTile
                    label="Serial / IMEI"
                    value={serializedItemCount > 0 ? `${serializedItemCount} validated` : 'Not required'}
                    icon={ShieldCheck}
                  />
                  <SummaryTile
                    label="Protection attached"
                    value={attachedProtection?.label ?? (serializedItemCount > 0 ? 'Declined / accessory' : 'Not required')}
                    icon={CheckCircle2}
                  />
                </div>
                <div className="mt-5 w-full max-w-3xl rounded-[10px] border border-[#C7D9EC] bg-white p-4 text-left">
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#285DE1]">Next action</div>
                  <div className="mt-1 text-sm text-[#4D4D4D]">
                    Scan the next product now, or inform the customer of the total and send the amount to the card terminal.
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={focusScanner} className="gap-2">
                      <ScanBarcode size={16} aria-hidden="true" />
                      Scan next item
                    </Button>
                    <Button type="button" onClick={startPayment} className="bg-[#285DE1] text-white hover:bg-[#1F4FC5]">
                      SPACEBAR: Send to Card Terminal
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white">
          <div className="border-b border-[#E5E5E5] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Active Cart</div>
                <div className="mt-1 text-lg font-semibold text-[#1E1E1E]">
                  Transaction S{String(sales.length + 1).padStart(3, '0')}
                </div>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={clearCart}
                disabled={cart.length === 0 || interactionsLocked}
                className="text-[#FC4646] hover:bg-[#FFE5E5] hover:text-[#FC4646]"
                aria-label="Clear cart"
              >
                <Trash2 size={18} aria-hidden="true" />
              </Button>
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setCustomerIndex((current) => current + 1)}
              disabled={interactionsLocked}
              className="mt-3 h-auto w-full justify-start gap-3 rounded-[10px] bg-[#F5F5F5] p-3 text-left hover:bg-[#EFEFEF]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E9F4FC] text-[#285DE1]">
                <CircleUserRound size={18} aria-hidden="true" />
              </div>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[#1E1E1E]">{selectedCustomer.name}</span>
                <span className="mt-0.5 block truncate text-xs font-normal text-[#4D4D4D]">{selectedCustomer.phone}</span>
              </span>
              <span className="text-xs font-medium text-[#285DE1]">Change</span>
            </Button>
          </div>

          <div className="space-y-2 bg-[#FAFAFA] p-3">
            {cart.length === 0 ? (
              <div className="flex h-full min-h-48 flex-col items-center justify-center text-center text-sm text-[#808080]">
                <ShoppingBag size={28} className="mb-3" aria-hidden="true" />
                No items in cart
              </div>
            ) : cart.map((item, index) => {
              const isPending = item.requiresSerial
                && (item.validationStatus !== 'validated' || item.serviceDecision === null);
              const inventory = getInventoryRecord(item.sku);
              const staleConfirmed = confirmedStaleItems.includes(item.cartKey);
              return (
                <div
                  key={item.cartKey}
                  className={`rounded-[12px] border bg-white p-3 ${
                    selectedItemId === item.cartKey
                      ? isPending
                        ? 'border-[#F59E0B] ring-2 ring-[#F59E0B]/20'
                        : 'border-[#285DE1] ring-2 ring-[#285DE1]/15'
                      : isPending
                        ? 'border-[#FDE68A]'
                        : 'border-[#E5E5E5]'
                  }`}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setSelectedItemId(item.cartKey)}
                    disabled={interactionsLocked}
                    className="h-auto w-full justify-start p-0 text-left hover:bg-transparent"
                  >
                    <ImageWithFallback src={item.image} alt="" className="h-12 w-12 shrink-0 rounded-[8px] object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[#1E1E1E]">{index + 1}. {item.productName}</span>
                      <span className="mt-0.5 block truncate text-xs font-normal text-[#4D4D4D]">{item.sku}</span>
                    </span>
                    <span className="text-right">
                      <span className="block text-sm font-semibold text-[#1E1E1E]">
                        {formatCurrency(item.price * item.quantity * (1 - item.discount / 100))}
                      </span>
                      <Badge className={`mt-1 border-0 ${isPending ? 'bg-[#FEF3C7] text-[#92400E]' : 'bg-[#E5FFFE] text-[#047857]'}`}>
                        {isPending ? 'Pending' : 'Ready'}
                      </Badge>
                    </span>
                  </Button>

                  {item.serial ? (
                    <div className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-[#047857]">
                      <Check size={13} aria-hidden="true" /> Serial / IMEI {item.serial}
                    </div>
                  ) : null}
                  {item.attachment ? (
                    <div className="mt-2 flex items-center justify-between rounded-[8px] bg-[#F5F5F5] px-2.5 py-2 text-xs">
                      <span className="flex min-w-0 items-center gap-2 text-[#4D4D4D]">
                        <ChevronRight size={13} className="shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.attachment.label}</span>
                      </span>
                      <span className="font-semibold text-[#1E1E1E]">{formatCurrency(item.attachment.price)}</span>
                    </div>
                  ) : null}

                  {inventory.syncStatus === 'stale' && !staleConfirmed ? (
                    <div className="mt-2 rounded-[8px] bg-[#FFFBEB] p-2.5 text-xs text-[#4D4D4D]">
                      <div className="font-semibold text-[#92400E]">Physical stock confirmation required</div>
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        onClick={() => setConfirmedStaleItems((current) => [...new Set([...current, item.cartKey])])}
                        className="mt-1 h-auto p-0 text-xs text-[#285DE1]"
                      >
                        Confirm physical unit
                      </Button>
                    </div>
                  ) : null}

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E5E5E5] pt-2">
                    {!item.requiresSerial ? (
                      <div className="flex items-center rounded-[8px] border border-[#E5E5E5] bg-white">
                        <Button type="button" variant="ghost" size="icon" onClick={() => changeQuantity(item, -1)} disabled={interactionsLocked || item.quantity <= 1} aria-label={`Decrease ${item.productName} quantity`} className="h-8 w-8">
                          <Minus size={14} aria-hidden="true" />
                        </Button>
                        <span className="min-w-8 text-center text-xs font-semibold">{item.quantity}</span>
                        <Button type="button" variant="ghost" size="icon" onClick={() => changeQuantity(item, 1)} disabled={interactionsLocked} aria-label={`Increase ${item.productName} quantity`} className="h-8 w-8">
                          <Plus size={14} aria-hidden="true" />
                        </Button>
                      </div>
                    ) : null}
                    <div className="flex items-center rounded-[8px] border border-[#E5E5E5] bg-white">
                      <Button type="button" variant="ghost" size="icon" onClick={() => changeDiscount(item, -5)} disabled={interactionsLocked || item.discount <= 0} aria-label={`Decrease ${item.productName} discount`} className="h-8 w-8">
                        <Minus size={14} aria-hidden="true" />
                      </Button>
                      <span className="min-w-12 text-center text-xs font-semibold">{item.discount}%</span>
                      <Button type="button" variant="ghost" size="icon" onClick={() => changeDiscount(item, 5)} disabled={interactionsLocked} aria-label={`Increase ${item.productName} discount`} className="h-8 w-8">
                        <Plus size={14} aria-hidden="true" />
                      </Button>
                    </div>
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeFromCart(item.cartKey)} disabled={interactionsLocked} aria-label={`Remove ${item.productName}`} className="ml-auto h-8 w-8 text-[#FC4646] hover:bg-[#FFE5E5] hover:text-[#FC4646]">
                      <Trash2 size={15} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="shrink-0 border-t border-[#E5E5E5] bg-white p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Transaction Ledger</div>
            <div className="mt-3 space-y-2 text-sm">
              <LedgerRow label="Merchandise" value={formatCurrency(merchandiseTotal)} />
              <LedgerRow label="Protection plans" value={formatCurrency(protectionTotal)} />
              <LedgerRow label="Accessories" value={formatCurrency(accessoriesTotal)} />
              <LedgerRow label="Discount" value={`−${formatCurrency(discountTotal)}`} valueClassName="text-[#047857]" />
              {hasPendingDiscountApproval ? (
                <div className="flex items-center justify-between gap-3 rounded-[8px] bg-[#FFFBEB] px-2.5 py-2 text-xs">
                  <span className="text-[#92400E]">Manager approval required</span>
                  <Button type="button" variant="link" size="sm" onClick={requestDiscountApproval} className="h-auto p-0 text-xs text-[#285DE1]">Approve</Button>
                </div>
              ) : discountApprover ? (
                <div className="text-xs text-[#047857]">Approved by {discountApprover}</div>
              ) : null}
              <LedgerRow label="Subtotal" value={formatCurrency(subtotal)} />
              <LedgerRow label={`Tax (${Math.round(TAX_RATE * 100)}%)`} value={formatCurrency(tax)} />
              <div className="flex items-center justify-between border-t border-[#E5E5E5] pt-3 text-lg font-semibold text-[#1E1E1E]">
                <span>Total due</span>
                <span className="text-xl text-[#285DE1]">{formatCurrency(total)}</span>
              </div>
            </div>

            <div className={`mt-3 flex items-start gap-2 rounded-[9px] p-2.5 text-xs ${readyToPay ? 'bg-[#E5FFFE] text-[#047857]' : 'bg-[#FFFBEB] text-[#92400E]'}`}>
              {readyToPay ? <CheckCircle2 size={15} className="shrink-0" aria-hidden="true" /> : <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />}
              <span>{paymentLockMessage}</span>
            </div>

            <Button
              type="button"
              size="lg"
              onClick={startPayment}
              disabled={!readyToPay}
              className="mt-3 h-12 w-full bg-[#285DE1] text-base font-semibold text-white hover:bg-[#1F4FC5]"
            >
              {cart.length === 0 ? 'Awaiting items' : readyToPay ? 'PRESS SPACEBAR TO PAY' : paymentLockMessage}
            </Button>
          </div>
        </aside>
      </div>

      <Dialog open={discountApprovalOpen} onOpenChange={setDiscountApprovalOpen}>
        <DialogContent className="border-[#E5E5E5] bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl text-[#1E1E1E]">Manager approval required</DialogTitle>
            <DialogDescription>
              Approve the {formatCurrency(discountTotal)} discount before payment.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-[12px] bg-[#F5F5F5] p-4">
            <LedgerRow label="Merchandise" value={formatCurrency(merchandiseTotal)} />
            <div className="mt-2"><LedgerRow label="Requested discount" value={`−${formatCurrency(discountTotal)}`} valueClassName="text-[#B45309]" /></div>
            <div className="mt-3 border-t border-[#E5E5E5] pt-3"><LedgerRow label="Final total with tax" value={formatCurrency(total)} valueClassName="text-[#285DE1]" /></div>
          </div>
          <div>
            <Label htmlFor="manager-pin">Manager PIN</Label>
            <Input
              id="manager-pin"
              type="password"
              inputMode="numeric"
              value={managerPin}
              onChange={(event) => {
                setManagerPin(event.target.value);
                setManagerApprovalError(null);
              }}
              placeholder="Enter manager PIN"
              className="mt-2"
            />
            <DemoHint label="Manager PIN" value={DEMO_MANAGER_PIN} className="mt-2" />
          </div>
          {managerApprovalError ? (
            <div className="rounded-[10px] border border-[#FECACA] bg-[#FFF8F8] p-3 text-sm text-[#B91C1C]" role="alert">
              {managerApprovalError}
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={() => setDiscountApprovalOpen(false)}>Cancel</Button>
            <Button type="button" onClick={approveDiscount} disabled={!managerPin} className="bg-[#285DE1] text-white hover:bg-[#1F4FC5]">Approve discount</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Sheet
        open={Boolean(selectedStockProduct)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedStockProduct(null);
            setExpandedStockBranchId(null);
          }
        }}
      >
        <SheetContent side="right" className="w-full gap-0 border-l border-[#E5E5E5] bg-[#F5F5F5] p-0 sm:max-w-lg">
          {selectedStockProduct && selectedStockInventory ? (
            <>
              <SheetHeader className="border-b border-[#E5E5E5] bg-white p-6 pr-14">
                <SheetTitle className="text-xl text-[#1E1E1E]">Availability at other locations</SheetTitle>
                <SheetDescription>Viewing another location does not change the active selling branch.</SheetDescription>
                <ProductIdentity
                  name={selectedStockProduct.name}
                  sku={selectedStockProduct.sku}
                  attributes={selectedStockProduct.attributes}
                  image={selectedStockProduct.image}
                  showImage
                  imageSize="md"
                  className="pt-2 text-left"
                />
              </SheetHeader>
              <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                <div className="rounded-[16px] border-2 border-[#285DE1] bg-white p-4">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#4D4D4D]">Active branch sellable</div>
                      <div className="mt-1 text-3xl font-semibold text-[#285DE1]">
                        {selectedStockInventory.syncStatus === 'offline' ? 'Unknown' : selectedStockInventory.available}
                      </div>
                    </div>
                    <div className="text-right text-xs text-[#4D4D4D]">
                      {selectedStockInventory.onHand} physical · {selectedStockInventory.reserved} reserved
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-[#4D4D4D]">Last sync {formatSnapshotTime(selectedStockInventory.lastSyncedAt)}</div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Retail branches</div>
                  <div className="overflow-hidden rounded-[14px] border border-[#E5E5E5] bg-white">
                    {selectedStockInventory.otherBranches.map((branch) => (
                      <div key={branch.branchId} className="border-b border-[#E5E5E5] last:border-0">
                        <div className="grid grid-cols-[1fr_auto_auto] items-center gap-3 px-4 py-3">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-[#1E1E1E]">{branch.branch}</div>
                            <div className="mt-1 text-xs text-[#4D4D4D]">{branch.syncStatus === 'snapshot' ? `Current · ${formatSnapshotTime(branch.lastSyncedAt)}` : 'Verification required'}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-mono text-lg font-semibold text-[#1E1E1E]">{branch.syncStatus === 'offline' ? '—' : branch.available}</div>
                            <div className="text-[10px] text-[#4D4D4D]">Sellable</div>
                          </div>
                          <Button type="button" size="sm" variant="ghost" onClick={() => setExpandedStockBranchId((current) => current === branch.branchId ? null : branch.branchId)}>View details</Button>
                        </div>
                        {expandedStockBranchId === branch.branchId ? (
                          <div className="border-t border-[#E5E5E5] bg-[#F7FAFD] px-4 py-3 text-xs text-[#4D4D4D]">
                            {branch.onHand} physical · {branch.reserved} reserved · {branch.onlinePool} online allocated. This stock cannot be added to the current sale.
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Central warehouse</div>
                  <div className="rounded-[14px] border border-[#E5E5E5] bg-white p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#F5F5F5] text-[#4D4D4D]"><IconPackage size={18} stroke={1.75} /></span>
                        <div>
                          <div className="font-semibold text-[#1E1E1E]">{selectedStockInventory.warehouse.location}</div>
                          <div className="mt-1 text-xs font-medium text-[#B45309]">Supply only · not available for direct retail sale</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-xl font-semibold text-[#1E1E1E]">{selectedStockInventory.warehouse.supply}</div>
                        <div className="text-xs text-[#4D4D4D]">Supply units</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

interface ServiceOptionProps {
  active: boolean;
  title: string;
  description: string;
  price: number;
  shortcut: string;
  icon: typeof ShieldCheck;
  onClick: () => void;
}

function ServiceOption({ active, title, description, price, shortcut, icon: Icon, onClick }: ServiceOptionProps) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      className={`h-auto w-full justify-start gap-3 rounded-[10px] p-3 text-left ${active ? 'border-[#285DE1] bg-[#E9F4FC]' : 'bg-white'}`}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[9px] ${active ? 'bg-[#285DE1] text-white' : 'bg-[#F5F5F5] text-[#4D4D4D]'}`}>
        <Icon size={18} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#1E1E1E]">{title}</span>
        <span className="mt-0.5 block text-xs font-normal text-[#4D4D4D]">{description}</span>
      </span>
      <span className="text-right">
        <span className="block text-sm font-semibold text-[#1E1E1E]">{price > 0 ? formatCurrency(price) : 'No charge'}</span>
        <Badge className="mt-1 border-0 bg-[#F5F5F5] text-[#4D4D4D]">{shortcut}</Badge>
      </span>
    </Button>
  );
}

interface SummaryTileProps {
  label: string;
  value: string;
  icon: typeof CircleUserRound;
}

function SummaryTile({ label, value, icon: Icon }: SummaryTileProps) {
  return (
    <div className="rounded-[10px] bg-white p-3">
      <Icon size={17} className="text-[#285DE1]" aria-hidden="true" />
      <div className="mt-3 text-xs text-[#4D4D4D]">{label}</div>
      <div className="mt-1 truncate text-sm font-semibold text-[#1E1E1E]">{value}</div>
    </div>
  );
}

function LedgerRow({ label, value, valueClassName = 'text-[#1E1E1E]' }: { label: string; value: string; valueClassName?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[#4D4D4D]">{label}</span>
      <span className={`font-semibold ${valueClassName}`}>{value}</span>
    </div>
  );
}
