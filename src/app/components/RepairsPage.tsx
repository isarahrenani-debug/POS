import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Barcode,
  Check,
  CheckCircle2,
  CircleDollarSign,
  CircleOff,
  Clock3,
  FileCheck2,
  FileSearch,
  LockKeyhole,
  PackageCheck,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  TriangleAlert,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  repairs,
  returnTransactions,
  type Repair,
  type ReturnLineItem,
  type ReturnTransaction,
} from '../data/mockData';
import { useProductCatalog } from '../context/ProductCatalogContext';
import { useWorkingBranch } from '../context/WorkingBranchContext';
import { formatCurrency } from '../../utils/currency';
import { DEMO_MANAGER_NAME, DEMO_MANAGER_PIN } from '../../utils/managerAuthorization';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Textarea } from './ui/textarea';
import { ProductIdentity } from './ProductIdentity';
import { OperationalActionBar } from './OperationalActionBar';
import { DemoHint } from './DemoHint';

type WorkflowStatus =
  | 'Awaiting Search'
  | 'Searching'
  | 'Transaction Found'
  | 'No Transaction Found'
  | 'Transaction Not Eligible'
  | 'Processing'
  | 'Completed'
  | 'Manager Review Required';
type ReturnType = 'standard' | 'warranty' | 'exchange' | 'store-credit';
type ServiceTab = 'return' | 'repair' | 'warranty';
type WarrantyResolution = 'repair' | 'replace' | 'manufacturer' | '';
type ConditionGrade = 'A' | 'B' | 'C' | 'D';
type RepairPhysicalCondition = 'clean' | 'wear' | 'damaged' | 'severe' | '';
type RepairPriority = 'standard' | 'urgent' | '';
type RepairRoute = 'branch' | 'central' | 'manufacturer' | '';
type SerialStatus = 'Not Checked' | 'Validating' | 'Matched' | 'Mismatch' | 'Manual Review';
type PrintType = 'summary' | 'route-tag';
type ValidationState = 'Passed' | 'Pending' | 'Failed' | 'Review Required';

interface RepairsPageProps {
  initialRepairId?: string | null;
  onNavigate?: (target: string) => void;
}

const BUSINESS_DATE = new Date('2021-12-24T13:30:00');
const TAX_RATE = 0.1;
const HIGH_VALUE_REVIEW_THRESHOLD = 1500;
const RETURN_REASONS = [
  'Changed Mind',
  'Unopened / Unwanted',
  'Wrong Product',
  'Damaged on Arrival',
  'Missing Parts',
  'Hardware Fault',
  'Software / Setup Issue',
  'Warranty Failure',
  'Duplicate Purchase',
  'Other',
];

const REPAIR_ISSUES = [
  'Will not power on',
  'Screen damage',
  'Battery issue',
  'Charging issue',
  'Software / setup',
  'Other',
];

const repairConditionConfig: Record<Exclude<RepairPhysicalCondition, ''>, {
  title: string;
  detail: string;
  className: string;
}> = {
  clean: {
    title: 'No visible damage',
    detail: 'Clean exterior',
    className: 'border-[#86E0B8] bg-[#F0FDF8] text-[#076044]',
  },
  wear: {
    title: 'Minor wear',
    detail: 'Normal use marks',
    className: 'border-[#9DBCF7] bg-[#F2F7FF] text-[#1747B8]',
  },
  damaged: {
    title: 'Damaged on arrival',
    detail: 'Crack, dent, or impact',
    className: 'border-[#F2C768] bg-[#FFFAEB] text-[#7A4700]',
  },
  severe: {
    title: 'Severely damaged',
    detail: 'Unsafe or major damage',
    className: 'border-[#F5A0A0] bg-[#FFF3F3] text-[#9F1D1D]',
  },
};

const conditionConfig: Record<ConditionGrade, {
  title: string;
  description: string;
  route: string;
  destination: string;
  icon: typeof Search;
  surfaceClass: string;
  borderClass: string;
  accentClass: string;
  badgeClass: string;
}> = {
  A: {
    title: 'Sealed Box / Pristine',
    description: 'Unopened packaging, complete accessories and no visible damage.',
    route: 'Return to Sellable Floor Stock',
    destination: 'Sellable Stock',
    icon: PackageCheck,
    surfaceClass: 'bg-[#F0FDF8] hover:bg-[#E7FAF2]',
    borderClass: 'border-[#86E0B8]',
    accentClass: 'bg-[#07875F] text-white',
    badgeClass: 'bg-[#D7F7E8] text-[#076044]',
  },
  B: {
    title: 'Open Box / Fully Functional',
    description: 'Opened packaging, device functional and all required parts present.',
    route: 'Route to Open-Box / Outlet Inventory',
    destination: 'Open-Box Outlet',
    icon: ShoppingBag,
    surfaceClass: 'bg-[#F2F7FF] hover:bg-[#E8F1FF]',
    borderClass: 'border-[#9DBCF7]',
    accentClass: 'bg-[#285DE1] text-white',
    badgeClass: 'bg-[#DCE8FF] text-[#1747B8]',
  },
  C: {
    title: 'Defective / Hardware Fault',
    description: 'Device has a confirmed or reported hardware defect.',
    route: 'Route to Manufacturer Repair Depot',
    destination: 'Repair Depot',
    icon: Wrench,
    surfaceClass: 'bg-[#FFFAEB] hover:bg-[#FFF4CF]',
    borderClass: 'border-[#F2C768]',
    accentClass: 'bg-[#C57909] text-white',
    badgeClass: 'bg-[#FCE9B5] text-[#7A4700]',
  },
  D: {
    title: 'Damaged / Incomplete',
    description: 'Physical damage, missing critical parts, or incomplete inspection.',
    route: 'Route to Quarantine / Manager Review',
    destination: 'Quarantine',
    icon: TriangleAlert,
    surfaceClass: 'bg-[#FFF3F3] hover:bg-[#FFE8E8]',
    borderClass: 'border-[#F5A0A0]',
    accentClass: 'bg-[#D93636] text-white',
    badgeClass: 'bg-[#FFDADA] text-[#9F1D1D]',
  },
};

const returnTypeLabels: Record<ReturnType, string> = {
  standard: 'Standard Return',
  warranty: 'Warranty Claim',
  exchange: 'Even-Value Exchange',
  'store-credit': 'Store Credit Return',
};

const serviceTabLabels: Record<ServiceTab, string> = {
  return: 'Return',
  repair: 'Repair',
  warranty: 'Warranty',
};

const serviceWorkflowSteps: Record<ServiceTab, string[]> = {
  return: ['Select Item', 'Details & Inspection', 'Refund Method', 'Review'],
  repair: ['Select Item', 'Device & Issue', 'Estimate & Routing', 'Review'],
  warranty: ['Select Item', 'Verify Coverage', 'Issue & Resolution', 'Review'],
};

const serviceDemoFixtures: Record<ServiceTab, {
  invoiceNumber: string;
  itemIndex: number;
}> = {
  return: {
    invoiceNumber: 'INV-2021-1048',
    itemIndex: 1,
  },
  warranty: {
    invoiceNumber: 'INV-2021-1197',
    itemIndex: 0,
  },
  repair: {
    invoiceNumber: 'INV-2021-1048',
    itemIndex: 0,
  },
};

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return ['input', 'textarea', 'select'].includes(tagName) || target.isContentEditable;
};

const daysSince = (value: string) =>
  Math.max(0, Math.floor((BUSINESS_DATE.getTime() - new Date(value).getTime()) / 86_400_000));

const getWindowStatus = (transaction: ReturnTransaction) => {
  const elapsed = daysSince(transaction.saleDate);
  if (elapsed < transaction.returnWindowDays) return 'Within Return Window';
  if (elapsed === transaction.returnWindowDays) return 'Final Day';
  return 'Outside Return Window';
};

const statusClassName = (status: string) => {
  if (['Passed', 'Matched', 'Within Return Window', 'Active', 'Completed'].includes(status)) {
    return 'bg-[#E5FFFE] text-[#047857]';
  }
  if (['Pending', 'Not Checked', 'Validating', 'Searching', 'Transaction Found'].includes(status)) {
    return 'bg-[#E9F4FC] text-[#285DE1]';
  }
  if (['Awaiting Search', 'Processing'].includes(status)) {
    return 'bg-[#F5F5F5] text-[#4D4D4D]';
  }
  if (['Review Required', 'Manual Review', 'Final Day', 'Manager Review Required'].includes(status)) {
    return 'bg-[#FFFBEB] text-[#92400E]';
  }
  return 'bg-[#FFF1F2] text-[#BE123C]';
};

export function RepairsPage({ initialRepairId, onNavigate }: RepairsPageProps) {
  const { products } = useProductCatalog();
  const { activeBranch } = useWorkingBranch();
  const searchTimer = useRef<number | null>(null);
  const processTimer = useRef<number | null>(null);
  const serialTimer = useRef<number | null>(null);

  const [workflowStatus, setWorkflowStatus] = useState<WorkflowStatus>('Awaiting Search');
  const [searchQuery, setSearchQuery] = useState('');
  const [transaction, setTransaction] = useState<ReturnTransaction | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [serviceTab, setServiceTab] = useState<ServiceTab>('return');
  const [activeStep, setActiveStep] = useState(0);
  const [returnQuantities, setReturnQuantities] = useState<Record<string, number>>({});
  const [returnType, setReturnType] = useState<ReturnType>('standard');
  const [serialInput, setSerialInput] = useState('');
  const [serialStatus, setSerialStatus] = useState<SerialStatus>('Not Checked');
  const [activationLockCleared, setActivationLockCleared] = useState(false);
  const [accessories, setAccessories] = useState({
    device: false,
    chargingCable: false,
    retailBox: false,
  });
  const [boxStatus, setBoxStatus] = useState('');
  const [functionalInspection, setFunctionalInspection] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [reportedIssue, setReportedIssue] = useState('');
  const [conditionGrade, setConditionGrade] = useState<ConditionGrade | null>(null);
  const [repairIssueCategory, setRepairIssueCategory] = useState('');
  const [repairPhysicalCondition, setRepairPhysicalCondition] = useState<RepairPhysicalCondition>('');
  const [repairPriority, setRepairPriority] = useState<RepairPriority>('');
  const [repairRoute, setRepairRoute] = useState<RepairRoute>('');
  const [repairTurnaround, setRepairTurnaround] = useState('');
  const [refundDestination, setRefundDestination] = useState('');
  const [warrantyResolution, setWarrantyResolution] = useState<WarrantyResolution>('');
  const [managerApproved, setManagerApproved] = useState(false);
  const [managerDialogOpen, setManagerDialogOpen] = useState(false);
  const [managerReason, setManagerReason] = useState('');
  const [managerCode, setManagerCode] = useState('');
  const [managerNotes, setManagerNotes] = useState('');
  const [managerError, setManagerError] = useState<string | null>(null);
  const [printType, setPrintType] = useState<PrintType | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [completionReference, setCompletionReference] = useState<string | null>(null);

  useEffect(() => {
    if (!initialRepairId) return;
    const repair = repairs.find((candidate) => candidate.id === initialRepairId);
    if (repair) setSearchQuery(repair.serialNumber);
  }, [initialRepairId]);

  useEffect(() => () => {
    if (searchTimer.current) window.clearTimeout(searchTimer.current);
    if (processTimer.current) window.clearTimeout(processTimer.current);
    if (serialTimer.current) window.clearTimeout(serialTimer.current);
  }, []);

  const selectedItems = transaction?.items.filter((item) => selectedItemIds.includes(item.id)) ?? [];
  const serializedItem = selectedItems.find((item) => item.serialNumber || item.imei) ?? null;
  const existingRepair = serviceTab === 'repair' && serializedItem
    ? repairs.find((repair) => repair.serialNumber === serializedItem.serialNumber)
    : null;
  const windowStatus = transaction ? getWindowStatus(transaction) : 'Within Return Window';
  const outsideWindow = windowStatus === 'Outside Return Window';
  const allAccessoriesChecked = Object.values(accessories).every(Boolean)
    && activationLockCleared;

  const refund = useMemo(() => {
    const selectedValues = selectedItems.map((item) => {
      const quantity = returnQuantities[item.id] ?? 1;
      const product = products.find((candidate) => candidate.id === item.productId);
      const gross = item.unitPrice * quantity;
      return {
        item,
        isAccessory: product?.category === 'Accessories',
        gross,
        discount: gross * (item.discount / 100),
      };
    });
    const itemReturnValue = selectedValues
      .filter((entry) => !entry.isAccessory)
      .reduce((sum, entry) => sum + entry.gross, 0);
    const accessoryReturnValue = selectedValues
      .filter((entry) => entry.isAccessory)
      .reduce((sum, entry) => sum + entry.gross, 0);
    const discountAllocation = selectedValues.reduce((sum, entry) => sum + entry.discount, 0);
    const protectionCredit = returnType === 'warranty'
      ? 0
      : selectedItems.reduce(
          (sum, item) =>
            sum + (item.protectionPlan?.cancellable ? item.protectionPlan.price * 0.75 : 0),
          0,
        );
    const promotionReversal = transaction?.riskFlags.includes('Previous return on this invoice')
      ? Math.min(25, (itemReturnValue + accessoryReturnValue) * 0.03)
      : 0;
    const refundableMerchandise = Math.max(
      0,
      itemReturnValue + accessoryReturnValue - discountAllocation - promotionReversal,
    );
    const restockingFee = conditionGrade === 'B' && returnType === 'standard'
      ? refundableMerchandise * 0.1
      : 0;
    const damageDeduction = conditionGrade === 'D' ? refundableMerchandise * 0.25 : 0;
    const nonRefundableCharges = selectedItems.reduce(
      (sum, item) =>
        sum + (item.protectionPlan && !item.protectionPlan.cancellable && returnType !== 'warranty'
          ? item.protectionPlan.price
          : 0),
      0,
    );
    const taxableRefund = Math.max(
      0,
      refundableMerchandise + protectionCredit - restockingFee - damageDeduction,
    );
    const taxAdjustment = taxableRefund * TAX_RATE;
    const finalRefund = returnType === 'warranty'
      ? 0
      : Math.max(
          0,
          taxableRefund + taxAdjustment - nonRefundableCharges,
        );
    return {
      itemReturnValue,
      protectionCredit,
      accessoryReturnValue,
      promotionReversal,
      discountAllocation,
      restockingFee,
      damageDeduction,
      nonRefundableCharges,
      taxAdjustment,
      finalRefund,
    };
  }, [
    conditionGrade,
    products,
    returnQuantities,
    returnType,
    selectedItems,
    transaction?.riskFlags,
  ]);

  const serialSatisfied = !serializedItem
    || serialStatus === 'Matched'
    || (serialStatus === 'Manual Review' && managerApproved);
  const reasonSatisfied = serviceTab === 'repair'
    ? Boolean(repairIssueCategory)
    : Boolean(returnReason)
      && (returnReason !== 'Other' || Boolean(reportedIssue.trim()))
      && (returnType !== 'warranty' || Boolean(reportedIssue.trim()))
      && (conditionGrade !== 'C' || Boolean(reportedIssue.trim()));
  const destinationSatisfied = serviceTab === 'warranty'
    ? Boolean(warrantyResolution)
    : serviceTab === 'repair'
      ? Boolean(repairPriority && repairRoute && repairTurnaround)
      : Boolean(refundDestination);
  const repairRouteLabel = repairRoute === 'branch'
    ? 'Branch diagnostics'
    : repairRoute === 'central'
      ? 'Central repair depot'
      : repairRoute === 'manufacturer'
        ? 'Manufacturer service'
        : 'Pending service route';
  const quantityValid = selectedItems.every((item) => {
    const quantity = returnQuantities[item.id] ?? 0;
    return quantity > 0 && quantity <= item.quantity - item.alreadyReturned;
  });
  const managerReasons = [
    ...(outsideWindow && returnType !== 'warranty' ? ['Outside return window'] : []),
    ...(serialStatus === 'Mismatch' || serialStatus === 'Manual Review' ? ['Serial / IMEI exception'] : []),
    ...(conditionGrade === 'D' ? ['Damaged or incomplete item'] : []),
    ...(refund.finalRefund > HIGH_VALUE_REVIEW_THRESHOLD ? ['High-value refund'] : []),
    ...(transaction?.riskFlags.includes('Previous return on this invoice') ? ['Previous return on invoice'] : []),
    ...(selectedItems.some((item) => (item.protectionPlan?.previousClaims ?? 0) > 0)
      ? ['Previous warranty claim']
      : []),
  ];
  const managerRequired = managerReasons.length > 0;

  const validations: { label: string; state: ValidationState }[] = [
    { label: 'Original transaction found', state: transaction ? 'Passed' : 'Pending' },
    { label: 'Item selected', state: selectedItems.length > 0 ? 'Passed' : 'Pending' },
    { label: 'Quantity valid', state: selectedItems.length === 0 ? 'Pending' : quantityValid ? 'Passed' : 'Failed' },
    {
      label: serviceTab === 'warranty'
        ? 'Warranty path eligible'
        : serviceTab === 'repair'
          ? 'Repair intake eligible'
          : 'Within return window',
      state: returnType === 'warranty' || !outsideWindow || managerApproved
        ? 'Passed'
        : 'Review Required',
    },
    {
      label: 'Serial / IMEI matched',
      state: !serializedItem
        ? 'Passed'
        : serialStatus === 'Matched'
          ? 'Passed'
          : serialStatus === 'Mismatch'
            ? 'Failed'
            : serialStatus === 'Manual Review'
              ? managerApproved ? 'Passed' : 'Review Required'
              : 'Pending',
    },
    {
      label: serviceTab === 'return'
        ? 'Return reason selected'
        : serviceTab === 'repair'
          ? 'Issue category selected'
          : 'Reported issue recorded',
      state: reasonSatisfied ? 'Passed' : 'Pending',
    },
    {
      label: serviceTab === 'repair' ? 'Physical condition recorded' : 'Condition grade / inspection',
      state: serviceTab === 'repair'
        ? repairPhysicalCondition ? 'Passed' : 'Pending'
        : !conditionGrade
          ? 'Pending'
          : conditionGrade === 'B' && !functionalInspection
            ? 'Pending'
            : 'Passed',
    },
    {
      label: serviceTab === 'repair' ? 'Device handover checked' : 'Accessories checked',
      state: !serializedItem
        ? 'Passed'
        : serviceTab === 'repair'
          ? accessories.device && activationLockCleared ? 'Passed' : 'Pending'
          : allAccessoriesChecked && boxStatus ? 'Passed' : 'Pending',
    },
    {
      label: serviceTab === 'return' ? 'Refund destination selected' : 'Service route selected',
      state: destinationSatisfied ? 'Passed' : 'Pending',
    },
    {
      label: 'Manager approval',
      state: !managerRequired ? 'Passed' : managerApproved ? 'Passed' : 'Review Required',
    },
  ];

  const validationReady = validations.every((item) => item.state === 'Passed')
    && serialSatisfied;
  const firstBlocker = validations.find((item) => item.state !== 'Passed');
  const actionLockMessage = firstBlocker
    ? `Locked: ${firstBlocker.label} is ${firstBlocker.state.toLowerCase()}.`
    : 'Ready to process.';
  const inspectionReady = serviceTab === 'repair'
    ? reasonSatisfied
      && Boolean(repairPhysicalCondition)
      && serialSatisfied
      && (!serializedItem || (accessories.device && activationLockCleared))
    : reasonSatisfied
      && Boolean(conditionGrade)
      && (conditionGrade !== 'B' || functionalInspection)
      && serialSatisfied
      && (!serializedItem || (allAccessoriesChecked && Boolean(boxStatus)));
  const workflowSteps = serviceWorkflowSteps[serviceTab];
  const finalStep = workflowSteps.length - 1;
  const canAdvanceStep = activeStep === 0
    ? selectedItems.length > 0
    : serviceTab === 'return'
      ? activeStep === 1
        ? inspectionReady
        : activeStep === 2
          ? destinationSatisfied
          : validationReady
      : serviceTab === 'repair'
        ? activeStep === 1
          ? inspectionReady
          : activeStep === 2
            ? selectedItems.length > 0
            : validationReady
        : activeStep === 1
          ? selectedItems.length > 0
          : activeStep === 2
            ? inspectionReady && Boolean(warrantyResolution)
            : validationReady;

  const resetWorkflow = () => {
    setWorkflowStatus('Awaiting Search');
    setSearchQuery('');
    setTransaction(null);
    setSelectedItemIds([]);
    setServiceTab('return');
    setActiveStep(0);
    setReturnQuantities({});
    setReturnType('standard');
    setSerialInput('');
    setSerialStatus('Not Checked');
    setActivationLockCleared(false);
    setAccessories({ device: false, chargingCable: false, retailBox: false });
    setBoxStatus('');
    setFunctionalInspection(false);
    setReturnReason('');
    setReportedIssue('');
    setConditionGrade(null);
    setRepairIssueCategory('');
    setRepairPhysicalCondition('');
    setRepairPriority('');
    setRepairRoute('');
    setRepairTurnaround('');
    setRefundDestination('');
    setWarrantyResolution('');
    setManagerApproved(false);
    setFeedback(null);
    setCompletionReference(null);
    setCancelDialogOpen(false);
  };

  const findTransaction = () => {
    const query = searchQuery.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!query) return;
    const demo = query === 'demo'
      ? { ...serviceDemoFixtures[serviceTab], tab: serviceTab }
      : null;
    setWorkflowStatus('Searching');
    setTransaction(null);
    setSelectedItemIds([]);
    setReturnQuantities({});
    setFeedback(null);
    searchTimer.current = window.setTimeout(() => {
      const match = demo
        ? returnTransactions.find((candidate) => candidate.invoiceNumber === demo.invoiceNumber)
        : returnTransactions.find((candidate) => {
        const identifiers = [
          candidate.id,
          candidate.invoiceNumber,
          candidate.orderNumber,
          candidate.receiptBarcode,
          candidate.customerPhone,
          ...candidate.items.flatMap((item) => [item.serialNumber, item.imei]),
        ];
        return identifiers
          .filter(Boolean)
          .some((identifier) =>
            identifier?.toLowerCase().replace(/[^a-z0-9]/g, '') === query
          );
        });
      if (!match) {
        setWorkflowStatus('No Transaction Found');
        return;
      }
      setTransaction(match);
      const demoItem = demo ? match.items[demo.itemIndex] : null;
      if (demo && demoItem) {
        setServiceTab(demo.tab);
        setSelectedItemIds([demoItem.id]);
        setReturnQuantities({ [demoItem.id]: Math.max(1, demoItem.quantity - demoItem.alreadyReturned) });
        setReturnType(demo.tab === 'return' ? 'standard' : 'warranty');
        setReturnReason(demo.tab === 'repair' ? 'Hardware Fault' : demo.tab === 'warranty' ? 'Warranty Failure' : '');
        setActiveStep(1);
        setFeedback(`${serviceTabLabels[demo.tab]} demo loaded. ${demoItem.productName} is selected.`);
      } else {
        setServiceTab('return');
        setReturnType('standard');
        setActiveStep(0);
      }
      setWorkflowStatus(match.items.length > 0 ? 'Transaction Found' : 'Transaction Not Eligible');
      const matchOutsideWindow = getWindowStatus(match) === 'Outside Return Window';
      setRefundDestination(
        match.paymentMethod.includes('Card')
          ? matchOutsideWindow ? '' : 'original-card'
          : 'cash',
      );
    }, 550);
  };

  const toggleItem = (item: ReturnLineItem) => {
    if (serviceTab === 'return' && (!item.eligible || item.quantity <= item.alreadyReturned)) return;
    const selected = selectedItemIds.includes(item.id);
    setSelectedItemIds((current) =>
      selected
        ? current.filter((id) => id !== item.id)
        : serviceTab === 'return'
          ? [...current, item.id]
          : [item.id],
    );
    setReturnQuantities((current) => ({
      ...current,
      [item.id]: selected ? 0 : Math.max(1, item.quantity - item.alreadyReturned),
    }));
    if (item.serialNumber || item.imei) {
      setSerialInput('');
      setSerialStatus('Not Checked');
      setActivationLockCleared(false);
      setAccessories({ device: false, chargingCable: false, retailBox: false });
    }
    if (serviceTab === 'repair') {
      setRepairIssueCategory('');
      setRepairPhysicalCondition('');
      setRepairPriority('');
      setRepairRoute('');
      setRepairTurnaround('');
      setReportedIssue('');
    }
    setFeedback(selected ? `${item.productName} removed from this return.` : `${item.productName} selected.`);
    setActiveStep(selected ? 0 : 1);
  };

  const handleReturnType = (type: ReturnType) => {
    setReturnType(type);
    setManagerApproved(false);
    if (type === 'warranty') setRefundDestination('');
    if (type === 'exchange') setRefundDestination('exchange');
    if (type === 'store-credit') setRefundDestination('store-credit');
    if (type === 'standard') {
      setRefundDestination(
        transaction?.paymentMethod.includes('Card')
          ? outsideWindow ? '' : 'original-card'
          : 'cash',
      );
    }
    setFeedback(`${returnTypeLabels[type]} workflow selected.`);
  };

  const handleServiceTab = (tab: ServiceTab) => {
    setServiceTab(tab);
    setSelectedItemIds((current) => current.slice(0, 1));
    setActiveStep(selectedItemIds.length > 0 ? 1 : 0);
    setManagerApproved(false);
    setCompletionReference(null);
    setWarrantyResolution('');
    setRepairIssueCategory('');
    setRepairPhysicalCondition('');
    setRepairPriority('');
    setRepairRoute('');
    setRepairTurnaround('');
    if (tab === 'return') {
      handleReturnType('standard');
      setFeedback('Return workflow selected.');
      return;
    }
    setReturnType('warranty');
    setRefundDestination('');
    setReturnReason(tab === 'repair' ? 'Hardware Fault' : 'Warranty Failure');
    setFeedback(`${serviceTabLabels[tab]} workflow selected for the chosen purchased item.`);
  };

  const verifySerial = () => {
    if (!serializedItem) return;
    const normalized = serialInput.trim().toUpperCase().replace(/\s+/g, '');
    if (!normalized) {
      setSerialStatus('Mismatch');
      setFeedback('Enter the returned serial number or IMEI.');
      return;
    }
    setSerialStatus('Validating');
    serialTimer.current = window.setTimeout(() => {
      const originalIdentifiers = [serializedItem.serialNumber, serializedItem.imei]
        .filter(Boolean)
        .map((value) => value?.toUpperCase().replace(/\s+/g, ''));
      const matched = originalIdentifiers.includes(normalized);
      setSerialStatus(matched ? 'Matched' : 'Mismatch');
      setFeedback(
        matched
          ? 'Returned device identifier matches the original transaction.'
          : 'Serial / IMEI mismatch. Refund processing is blocked pending manager review.',
      );
    }, 500);
  };

  const requestManagerReview = () => {
    setManagerReason(managerReasons.join('; ') || 'Policy exception');
    setManagerCode('');
    setManagerNotes('');
    setManagerError(null);
    setManagerDialogOpen(true);
    setWorkflowStatus('Manager Review Required');
  };

  const approveManagerReview = () => {
    if (!managerReason.trim() || managerCode !== DEMO_MANAGER_PIN) {
      setManagerError(`A review reason and valid manager authorization code are required. Demo code: ${DEMO_MANAGER_PIN}.`);
      return;
    }
    setManagerApproved(true);
    if (serialStatus === 'Mismatch') setSerialStatus('Manual Review');
    setManagerDialogOpen(false);
    if (!transaction) {
      setWorkflowStatus('Awaiting Search');
      setFeedback('Manager review request recorded. Continue only after locating the original transaction.');
    } else {
      setWorkflowStatus('Transaction Found');
      setFeedback(`Manager override recorded by ${DEMO_MANAGER_NAME}.`);
    }
  };

  const processReturn = () => {
    if (!validationReady || workflowStatus === 'Processing') return;
    setWorkflowStatus('Processing');
    setFeedback(serviceTab === 'repair'
      ? 'Creating the repair job and writing the intake audit record…'
      : serviceTab === 'warranty'
        ? 'Creating the warranty claim and writing the audit record…'
        : 'Processing the return and writing the audit record…');
    processTimer.current = window.setTimeout(() => {
      const prefix = serviceTab === 'repair'
        ? 'REP'
        : serviceTab === 'warranty'
          ? 'CLM'
          : returnType === 'exchange'
            ? 'EXC'
            : 'RET';
      setCompletionReference(`${prefix}-${String(Date.now()).slice(-7)}`);
      setWorkflowStatus('Completed');
    }, 900);
  };

  const primaryActionLabel = existingRepair
    ? `Continue Repair ${existingRepair.id}`
    : serviceTab === 'repair'
      ? 'Create Repair Job'
    : serviceTab === 'warranty'
      ? 'Create Warranty Claim'
    : returnType === 'exchange'
      ? 'Process Even-Value Exchange'
      : returnType === 'store-credit'
        ? 'Issue DGLAND Store Credit'
        : refundDestination === 'store-credit'
          ? 'Issue DGLAND Store Credit'
          : 'Issue Original Tender Refund';

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target) || workflowStatus === 'Completed') return;
      if (!['F5', 'F6', 'F7', 'F8', 'F9', 'F10'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'F5' && existingRepair) {
        setFeedback(`Existing repair ${existingRepair.id} is open for continued service.`);
      } else if (event.key === 'F5' && validationReady) {
        processReturn();
      }
      if (event.key === 'F6' && transaction && returnType !== 'warranty') {
        setRefundDestination('store-credit');
        setFeedback('DGLAND Store Credit selected.');
      }
      if (event.key === 'F7' && transaction) {
        handleReturnType(returnType === 'warranty' ? 'warranty' : 'exchange');
      }
      if (event.key === 'F8' && transaction) setCancelDialogOpen(true);
      if (event.key === 'F9' && transaction) {
        setPrintType(conditionGrade === 'C' || returnType === 'warranty' ? 'route-tag' : 'summary');
      }
      if (event.key === 'F10' && transaction && managerRequired) requestManagerReview();
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [
    conditionGrade,
    existingRepair?.id,
    managerRequired,
    returnType,
    transaction?.id,
    validationReady,
    workflowStatus,
  ]);

  if (workflowStatus === 'Completed' && transaction && completionReference) {
    const route = serviceTab === 'repair'
      ? repairRouteLabel
      : conditionGrade
        ? conditionConfig[conditionGrade].route
        : 'Pending disposition';
    return (
      <div className="space-y-4">
        <PageHeader
          branch={activeBranch?.name ?? 'No active branch'}
          workflowStatus={workflowStatus}
        />
        <section className="rounded-[18px] border border-[#A7F3D0] bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E5FFFE] text-[#00A69E]">
            <CheckCircle2 size={30} aria-hidden="true" />
          </div>
          <div className="mt-4 text-2xl font-semibold text-[#1E1E1E]">Workflow Completed</div>
          <div className="mt-1 text-sm text-[#4D4D4D]">
            {serviceTab === 'return' ? returnTypeLabels[returnType] : `${serviceTabLabels[serviceTab]} Service`} · {completionReference}
          </div>
          <div className="mx-auto mt-6 grid max-w-4xl gap-3 text-left sm:grid-cols-2 lg:grid-cols-4">
            <SummaryTile label="Original invoice" value={transaction.invoiceNumber} />
            <SummaryTile label="Operation" value={serviceTab === 'return' ? returnTypeLabels[returnType] : `${serviceTabLabels[serviceTab]} Service`} />
            <SummaryTile
              label={serviceTab === 'return' ? 'Refund destination' : serviceTab === 'repair' ? 'Service route' : 'Claim route'}
              value={serviceTab === 'return'
                ? getDestinationLabel(refundDestination, transaction)
                : serviceTab === 'repair'
                  ? repairRouteLabel
                  : 'Warranty claim routing'}
            />
            <SummaryTile
              label={serviceTab === 'return' ? 'Final refund' : serviceTab === 'repair' ? 'Priority' : 'Customer charge'}
              value={serviceTab === 'return'
                ? formatCurrency(refund.finalRefund)
                : serviceTab === 'repair'
                  ? repairPriority === 'urgent' ? 'Urgent' : 'Standard'
                  : formatCurrency(0)}
              emphasis
            />
          </div>
          <div className="mx-auto mt-3 max-w-4xl rounded-[10px] bg-[#F5F5F5] p-4 text-left">
            <div className="text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Stock disposition</div>
            <div className="mt-1 text-sm font-semibold text-[#1E1E1E]">{route}</div>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button type="button" variant="outline" onClick={() => setPrintType('summary')} className="gap-2">
              <Printer size={16} aria-hidden="true" /> Print Customer Receipt
            </Button>
            <Button type="button" variant="outline" onClick={() => setPrintType('route-tag')} className="gap-2">
              <Barcode size={16} aria-hidden="true" /> Print Warehouse / Repair Tag
            </Button>
            <Button type="button" onClick={resetWorkflow} className="bg-[#285DE1] text-white hover:bg-[#1F4FC5]">
              Start New Service
            </Button>
            <Button type="button" variant="ghost" onClick={() => onNavigate?.('dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </section>
        <PrintDialog
          type={printType}
          onClose={() => setPrintType(null)}
          transaction={transaction}
          selectedItems={selectedItems}
          reason={serviceTab === 'repair' ? repairIssueCategory : returnReason}
          conditionGrade={conditionGrade}
          physicalCondition={repairPhysicalCondition ? repairConditionConfig[repairPhysicalCondition].title : ''}
          refund={refund}
          destination={serviceTab === 'return'
            ? getDestinationLabel(refundDestination, transaction)
            : serviceTab === 'repair'
              ? repairRouteLabel
              : 'Warranty service'}
          reference={completionReference}
          issue={reportedIssue}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        branch={activeBranch?.name ?? 'No active branch'}
        workflowStatus={workflowStatus}
      />

      <ServiceTabs
        activeTab={serviceTab}
        onChange={handleServiceTab}
        transaction={transaction}
        selectedItems={selectedItems}
        windowStatus={windowStatus}
      />

      <section className="rounded-[16px] border border-[#E5E5E5] bg-white p-4">
        <div className="flex flex-col gap-2 lg:flex-row">
          <div className="relative flex-1">
            <Search size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#808080]" aria-hidden="true" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  findTransaction();
                }
              }}
              disabled={workflowStatus === 'Searching' || workflowStatus === 'Processing'}
              placeholder={
                serviceTab === 'return'
                  ? 'Search invoice, order, phone or receipt barcode...'
                  : serviceTab === 'repair'
                    ? 'Search repair ID, serial, invoice or customer phone...'
                    : 'Search serial, IMEI, invoice or customer phone...'
              }
              aria-label="Find original transaction"
              className="h-12 rounded-[10px] pl-12 text-base"
            />
          </div>
          <Button
            type="button"
            onClick={findTransaction}
            disabled={!searchQuery.trim() || workflowStatus === 'Searching'}
            className="h-12 gap-2 bg-[#285DE1] px-5 text-white hover:bg-[#1F4FC5]"
          >
            {workflowStatus === 'Searching'
              ? <RefreshCw size={17} className="animate-spin" aria-hidden="true" />
              : <FileSearch size={17} aria-hidden="true" />}
            {serviceTab === 'repair' ? 'Find Device / Repair' : serviceTab === 'warranty' ? 'Verify Purchase' : 'Find Transaction'}
          </Button>
        </div>
        <div className="mt-2 text-xs text-[#4D4D4D]">
          {serviceTab === 'return'
            ? 'Invoice · order number · receipt barcode · customer phone'
            : serviceTab === 'repair'
              ? 'Repair ID · Serial/IMEI · invoice · customer phone'
              : 'Serial/IMEI · invoice · customer phone · protection record'}
        </div>
      </section>

      {feedback ? (
        <div className="flex items-start gap-2 rounded-[10px] border border-[#C7D9EC] bg-[#F7FAFD] p-3 text-sm text-[#285DE1]" role="status">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          {feedback}
        </div>
      ) : null}

      {workflowStatus === 'Awaiting Search' || workflowStatus === 'Searching' ? (
        <EmptyState
          loading={workflowStatus === 'Searching'}
          title={workflowStatus === 'Searching' ? 'Searching transaction records…' : 'Awaiting original transaction'}
          description={
            workflowStatus === 'Searching'
              ? 'Checking invoice, order, receipt, customer, and device identifiers.'
              : 'Find the original purchase before selecting items or calculating a refund.'
          }
        />
      ) : null}

      {workflowStatus === 'No Transaction Found' ? (
        <StateMessage
          tone="warning"
          title="No transaction found"
          description="No purchase matched this identifier. Verify the receipt or submit the case for manager review."
          actionLabel="Submit for Manager Review"
          onAction={requestManagerReview}
        />
      ) : null}

      {workflowStatus === 'Transaction Not Eligible' && transaction ? (
        <StateMessage
          tone="danger"
          title="Transaction found, but no items are eligible"
          description="All purchased quantities were already returned or the line items are excluded by policy."
          actionLabel="Start another search"
          onAction={resetWorkflow}
        />
      ) : null}

      {transaction && workflowStatus !== 'Transaction Not Eligible' && workflowStatus !== 'No Transaction Found' ? (
        <>
        <div className="space-y-4">
          <div className="contents">
            <Panel title="Transaction Summary" icon={FileCheck2}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-sm font-semibold text-[#285DE1]">{transaction.invoiceNumber}</div>
                  <div className="mt-1 text-sm font-semibold text-[#1E1E1E]">{transaction.customerName}</div>
                  <div className="mt-1 text-xs text-[#4D4D4D]">
                    {new Date(transaction.saleDate).toLocaleDateString('en-US')} · {transaction.maskedPayment}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={`border-0 ${statusClassName(windowStatus)}`}>{windowStatus}</Badge>
                  <Badge className="border-0 bg-[#E9F4FC] text-[#285DE1]">{formatCurrency(transaction.receiptTotal)}</Badge>
                </div>
              </div>
              <details className="mt-3 border-t border-[#E5E5E5] pt-3">
                <summary className="cursor-pointer text-xs font-semibold text-[#285DE1]">View transaction and policy details</summary>
                <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-4">
                  <AuditValue label="Order" value={transaction.orderNumber} />
                  <AuditValue label="Membership" value={transaction.membershipStatus} />
                  <AuditValue label="Original register" value={transaction.originalRegister} />
                  <AuditValue label="Sales associate" value={transaction.salesAssociate} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge className="border-0 bg-[#F5F5F5] text-[#4D4D4D]">Invoice {transaction.status}</Badge>
                  {transaction.riskFlags.length > 0 ? transaction.riskFlags.map((flag) => (
                    <Badge key={flag} className="gap-1 border-0 bg-[#FFFBEB] text-[#92400E]">
                      <TriangleAlert size={12} aria-hidden="true" /> {flag}
                    </Badge>
                  )) : (
                    <Badge className="gap-1 border-0 bg-[#E5FFFE] text-[#047857]">
                      <CheckCircle2 size={12} aria-hidden="true" /> No risk flags
                    </Badge>
                  )}
                </div>
              </details>
            </Panel>

            {activeStep === 0 ? (
            <Panel title="Purchased Items" icon={ShoppingBag}>
              <div className="space-y-2">
                {transaction.items.map((item) => {
                  const selected = selectedItemIds.includes(item.id);
                  const returned = item.alreadyReturned >= item.quantity;
                  const selectable = serviceTab === 'return'
                    ? item.eligible && !returned
                    : true;
                  const product = products.find((candidate) => candidate.id === item.productId);
                  const itemStatus = returned ? 'Already Returned' : !item.eligible ? 'Not Eligible' : selected ? 'Selected' : 'Keeping';
                  return (
                    <div
                      key={item.id}
                      className={`rounded-[12px] border p-3 ${
                        selected ? 'border-[#285DE1] bg-[#F7FAFD] ring-1 ring-[#285DE1]/15' : 'border-[#E5E5E5] bg-white'
                      }`}
                    >
                      <div className="grid items-center gap-3 md:grid-cols-[auto_minmax(0,1fr)_auto_auto]">
                        <Checkbox
                          checked={selected}
                          disabled={!selectable}
                          onCheckedChange={() => toggleItem(item)}
                          aria-label={`Select ${item.productName} for ${serviceTab}`}
                        />
                        <ProductIdentity
                          name={item.productName}
                          sku={item.sku}
                          attributes={product?.attributes}
                          image={product?.image}
                          showImage={Boolean(product?.image)}
                          imageSize="sm"
                          identifiers={item.imei
                            ? [{ label: 'IMEI', value: item.imei }]
                            : item.serialNumber
                              ? [{ label: 'S/N', value: item.serialNumber }]
                              : undefined}
                        />
                        <div className="text-right text-xs">
                          <div className="font-semibold text-[#1E1E1E]">{formatCurrency(item.unitPrice)}</div>
                          <div className="mt-1 text-[#4D4D4D]">Purchased {item.quantity} · Returned {item.alreadyReturned}</div>
                          {item.protectionPlan ? <div className="mt-1 text-[#285DE1]">{item.protectionPlan.name}</div> : null}
                        </div>
                        <div className="flex items-center gap-2">
                          {selected && serviceTab === 'return' ? (
                            <Input
                              type="number"
                              min="1"
                              max={item.quantity - item.alreadyReturned}
                              value={returnQuantities[item.id] ?? 1}
                              onChange={(event) => setReturnQuantities((current) => ({
                                ...current,
                                [item.id]: Math.max(0, Number(event.target.value)),
                              }))}
                              aria-label={`Return quantity for ${item.productName}`}
                              className="h-9 w-16"
                            />
                          ) : null}
                          <Badge className={`gap-1 border-0 ${statusClassName(
                            itemStatus === 'Selected' ? 'Passed' : returned || !item.eligible ? 'Failed' : 'Pending',
                          )}`}>
                            {itemStatus === 'Selected' ? <Check size={12} aria-hidden="true" /> : null}
                            {itemStatus}
                          </Badge>
                        </div>
                      </div>
                      {!selectable && item.ineligibleReason ? (
                        <div className="mt-2 text-xs text-[#BE123C]">{item.ineligibleReason}</div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </Panel>
            ) : null}

            {selectedItems[0] && activeStep > 0 ? (
              <section className="flex flex-wrap items-center gap-4 rounded-[14px] border border-[#C7D9EC] bg-white p-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-[#4D4D4D]">Selected product</div>
                  <div className="mt-1 truncate text-sm font-semibold text-[#1E1E1E]">{selectedItems[0].productName}</div>
                  <div className="mt-1 font-mono text-xs text-[#4D4D4D]">
                    {selectedItems[0].sku}
                    {serializedItem ? ` · ${serializedItem.imei ? 'IMEI' : 'S/N'} ${serializedItem.imei ?? serializedItem.serialNumber}` : ''}
                  </div>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setActiveStep(0)}>Change item</Button>
              </section>
            ) : null}

            {!existingRepair ? (
              <WorkflowStepper steps={workflowSteps} activeStep={activeStep} />
            ) : null}

            {serviceTab === 'repair' && existingRepair ? (
              <Panel title={`Repair Tracking · ${existingRepair.id}`} icon={Wrench}>
                <ExistingRepairTracker repair={existingRepair} />
              </Panel>
            ) : null}

            {serviceTab === 'return' && activeStep === 1 ? (
            <Panel title="Return Type" icon={ArrowLeftRight}>
              <div className="grid gap-2 sm:grid-cols-2">
                {(['standard', 'exchange', 'store-credit'] as ReturnType[]).map((type) => (
                  <Button
                    key={type}
                    type="button"
                    variant="outline"
                    onClick={() => handleReturnType(type)}
                    className={`h-auto justify-start rounded-[10px] p-3 text-left ${
                      returnType === type ? 'border-[#285DE1] bg-[#E9F4FC] text-[#285DE1]' : ''
                    }`}
                  >
                    <span>
                      <span className="block text-sm font-semibold">{returnTypeLabels[type]}</span>
                      <span className="mt-1 block text-xs font-normal text-[#4D4D4D]">
                        {type === 'standard' && 'Refund eligible value to an approved destination.'}
                        {type === 'warranty' && 'Create a covered repair or replacement claim.'}
                        {type === 'exchange' && 'Exchange against an approved equal-value replacement.'}
                        {type === 'store-credit' && 'Return eligible value to DGLAND Store Credit.'}
                      </span>
                    </span>
                  </Button>
                ))}
              </div>
            </Panel>
            ) : null}

            {serviceTab === 'repair' && activeStep === 1 ? (
              <Panel title="Quick Repair Intake" icon={Wrench}>
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">What is wrong?</div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {REPAIR_ISSUES.map((issue) => {
                      const selected = repairIssueCategory === issue;
                      return (
                        <Button
                          key={issue}
                          type="button"
                          variant="outline"
                          onClick={() => setRepairIssueCategory(issue)}
                          className={`h-12 justify-start whitespace-normal rounded-[10px] px-3 text-left text-xs font-semibold ${
                            selected ? 'border-[#285DE1] bg-[#E9F4FC] text-[#1747B8] ring-1 ring-[#285DE1]' : 'border-[#D7D7D7] bg-white'
                          }`}
                        >
                          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected ? 'border-[#285DE1] bg-[#285DE1] text-white' : 'border-[#A0A0A0] text-transparent'
                          }`}>
                            <Check size={12} aria-hidden="true" />
                          </span>
                          {issue}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-5 border-t border-[#E5E5E5] pt-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Physical condition at check-in</div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {(Object.keys(repairConditionConfig) as Exclude<RepairPhysicalCondition, ''>[]).map((condition) => {
                      const config = repairConditionConfig[condition];
                      const selected = repairPhysicalCondition === condition;
                      return (
                        <Button
                          key={condition}
                          type="button"
                          variant="outline"
                          onClick={() => setRepairPhysicalCondition(condition)}
                          className={`h-auto min-h-20 items-start justify-start whitespace-normal rounded-[10px] border-2 p-3 text-left ${config.className} ${
                            selected ? 'ring-2 ring-[#1E1E1E] ring-offset-1' : ''
                          }`}
                        >
                          <span>
                            <span className="flex items-center gap-1.5 text-xs font-bold">
                              {selected ? <CheckCircle2 size={15} aria-hidden="true" /> : null}
                              {config.title}
                            </span>
                            <span className="mt-1 block text-[11px] font-medium opacity-75">{config.detail}</span>
                          </span>
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4">
                  <Label htmlFor="repair-notes">Fault notes · Optional</Label>
                  <Textarea
                    id="repair-notes"
                    value={reportedIssue}
                    onChange={(event) => setReportedIssue(event.target.value)}
                    placeholder="Add symptoms, diagnostic observations, or customer expectations"
                    className="mt-2 min-h-16"
                  />
                </div>
              </Panel>
            ) : null}

            {(serviceTab === 'return' && activeStep === 1)
              || (serviceTab === 'warranty' && activeStep === 2) ? (
            <Panel
              title={serviceTab === 'return' ? 'Return Reason' : 'Warranty Claim Details'}
              icon={serviceTab === 'warranty' ? ShieldCheck : FileSearch}
            >
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="return-reason">{serviceTab === 'return' ? 'Reason' : 'Issue category'}</Label>
                  <Select value={returnReason} onValueChange={setReturnReason}>
                    <SelectTrigger id="return-reason" className="mt-2">
                      <SelectValue placeholder="Select a reportable reason" />
                    </SelectTrigger>
                    <SelectContent>
                      {RETURN_REASONS.map((reason) => <SelectItem key={reason} value={reason}>{reason}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="reported-issue">
                    {serviceTab === 'return' ? 'Customer Reported Issue' : 'Fault description · Required'}
                    {(returnType === 'warranty' || returnReason === 'Other' || conditionGrade === 'C') ? ' · Required' : ''}
                  </Label>
                  <Textarea
                    id="reported-issue"
                    value={reportedIssue}
                    onChange={(event) => setReportedIssue(event.target.value)}
                    placeholder={serviceTab === 'return'
                      ? 'Record the customer’s description and observed symptoms'
                      : 'Record symptoms, diagnostic observations, and customer expectations'}
                    className="mt-2 min-h-20"
                  />
                </div>
              </div>
            </Panel>
            ) : null}

            {(serviceTab === 'return' && activeStep === 1)
              || (serviceTab === 'warranty' && activeStep === 2) ? (
            <Panel title="Choose Condition & Stock Route" icon={PackageCheck}>
              <div className="mb-3 flex items-center gap-2 rounded-[10px] bg-[#E9F4FC] px-3 py-2 text-xs font-medium text-[#194B78]">
                <ArrowRight size={16} className="shrink-0" aria-hidden="true" />
                One selection sets the condition and routes the product to its next destination.
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {(Object.keys(conditionConfig) as ConditionGrade[]).map((grade) => {
                  const config = conditionConfig[grade];
                  const ConditionIcon = config.icon;
                  const selected = conditionGrade === grade;
                  return (
                    <Button
                      key={grade}
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setConditionGrade(grade);
                        setManagerApproved(false);
                        setFeedback(`${config.title} selected · ${config.route}.`);
                      }}
                      className={`relative h-auto w-full min-w-0 items-stretch justify-start overflow-hidden whitespace-normal rounded-[12px] border-2 p-0 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${config.surfaceClass} ${config.borderClass} ${
                        selected ? 'ring-2 ring-[#1E1E1E] ring-offset-2' : ''
                      }`}
                    >
                      <span className={`flex w-14 shrink-0 flex-col items-center justify-center gap-1.5 self-stretch ${config.accentClass}`}>
                        <ConditionIcon size={21} strokeWidth={2.25} aria-hidden="true" />
                        <span className="text-lg font-bold leading-none">{grade}</span>
                      </span>
                      <span className="min-w-0 flex-1 p-3.5">
                        <span className="flex items-start justify-between gap-2">
                          <span className="block text-[15px] font-bold leading-tight text-[#1E1E1E]">{config.title}</span>
                          {selected ? <CheckCircle2 size={19} className="shrink-0 text-[#1E1E1E]" aria-hidden="true" /> : null}
                        </span>
                        <span className="mt-1.5 block break-words text-xs font-normal leading-relaxed text-[#4D4D4D]">{config.description}</span>
                        <span className="mt-3 flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.04em] ${config.badgeClass}`}>
                            {config.destination}
                          </span>
                          <span className="text-[11px] font-semibold text-[#4D4D4D]">{config.route}</span>
                        </span>
                      </span>
                    </Button>
                  );
                })}
              </div>
              {conditionGrade === 'B' ? (
                <div className="mt-3 rounded-[10px] border border-[#C7D9EC] bg-[#F7FAFD] p-3">
                  <CheckRow
                    label="Functional inspection completed and device passed"
                    checked={functionalInspection}
                    onCheckedChange={setFunctionalInspection}
                  />
                </div>
              ) : null}
            </Panel>
            ) : null}
          </div>

          <div className="contents">
            {serviceTab === 'warranty' && activeStep === 1 && !selectedItems.some((item) => item.protectionPlan) ? (
              <Panel title="Coverage Verification" icon={ShieldCheck}>
                <div className="flex items-start gap-3 rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] p-4">
                  <TriangleAlert size={20} className="mt-0.5 shrink-0 text-[#92400E]" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-[#1E1E1E]">Manual manufacturer review required</div>
                    <div className="mt-1 text-sm text-[#4D4D4D]">
                      No active DGLAND protection plan was found. Continue to record the issue and route the claim for manufacturer coverage review.
                    </div>
                  </div>
                </div>
              </Panel>
            ) : null}

            {serializedItem && (((serviceTab === 'return' || serviceTab === 'repair') && activeStep === 1)
              || (serviceTab === 'warranty' && activeStep === 2)) ? (
              <Panel title={serviceTab === 'repair' ? 'Device Check-In' : 'Device & Serial Verification'} icon={Barcode}>
                <div className="grid grid-cols-2 gap-3">
                  <AuditValue label="Original Serial / IMEI" value={serializedItem.imei ?? serializedItem.serialNumber ?? 'Not recorded'} />
                  <div>
                    <div className="text-xs text-[#4D4D4D]">Match status</div>
                    <Badge className={`mt-1 border-0 ${statusClassName(serialStatus)}`}>{serialStatus}</Badge>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Input
                    value={serialInput}
                    onChange={(event) => {
                      setSerialInput(event.target.value.toUpperCase());
                      setSerialStatus('Not Checked');
                      setManagerApproved(false);
                    }}
                    placeholder="Scan returned Serial / IMEI"
                    className="font-mono uppercase"
                  />
                  <Button type="button" onClick={verifySerial} disabled={serialStatus === 'Validating'} className="bg-[#285DE1] text-white hover:bg-[#1F4FC5]">
                    {serialStatus === 'Validating' ? 'Validating…' : 'Verify'}
                  </Button>
                </div>
                {serialStatus === 'Mismatch' ? (
                  <div className="mt-2 flex items-start gap-2 text-xs text-[#BE123C]" role="alert">
                    <XCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                    Identifier does not match the original transaction. Processing is blocked.
                  </div>
                ) : null}
                <div className="mt-4 space-y-2 border-t border-[#E5E5E5] pt-3">
                  {serviceTab === 'repair' ? (
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">
                      Confirm device readiness and items received
                    </div>
                  ) : null}
                  <CheckRow
                    label="Activation / account lock removed"
                    checked={activationLockCleared}
                    onCheckedChange={setActivationLockCleared}
                  />
                  {([
                    ['device', 'Device'],
                    ['chargingCable', serviceTab === 'repair' ? 'Charging cable received' : 'Charging cable / required power accessory'],
                    ['retailBox', serviceTab === 'repair' ? 'Retail box received' : 'Retail box and package inserts'],
                  ] as const).map(([key, label]) => (
                    <CheckRow
                      key={key}
                      label={label}
                      checked={accessories[key]}
                      onCheckedChange={(checked) => setAccessories((current) => ({ ...current, [key]: checked }))}
                    />
                  ))}
                  {serviceTab !== 'repair' ? (
                    <div>
                      <Label htmlFor="box-status">Box / package status</Label>
                      <Select value={boxStatus} onValueChange={setBoxStatus}>
                        <SelectTrigger id="box-status" className="mt-2">
                          <SelectValue placeholder="Select package condition" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="sealed">Factory sealed</SelectItem>
                          <SelectItem value="complete-open">Opened and complete</SelectItem>
                          <SelectItem value="damaged">Damaged packaging</SelectItem>
                          <SelectItem value="missing">Box missing</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}
                </div>
              </Panel>
            ) : null}

            {serviceTab === 'warranty' && activeStep === 1 && selectedItems.some((item) => item.protectionPlan) ? (
              <Panel title="Coverage Verified" icon={ShieldCheck}>
                {selectedItems.filter((item) => item.protectionPlan).map((item) => {
                  const plan = item.protectionPlan!;
                  const duplicateClaim = plan.previousClaims > 0;
                  return (
                    <div key={item.id} className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-[#1E1E1E]">{plan.name}</div>
                          <div className="mt-1 text-xs text-[#4D4D4D]">{plan.coverage}</div>
                        </div>
                        <Badge className={`border-0 ${statusClassName(duplicateClaim ? 'Review Required' : 'Active')}`}>
                          {duplicateClaim ? 'Manager Review Required' : 'Active'}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <InfoTile label="Plan term" value={`${plan.startDate} – ${plan.expiryDate}`} />
                        <InfoTile label="Previous claims" value={`${plan.previousClaims}`} />
                        <InfoTile label="Claim eligibility" value={duplicateClaim ? 'Manual review' : 'Eligible'} />
                        <InfoTile label="Pro-rata cancellation" value={plan.cancellable ? 'Eligible' : 'Not eligible'} />
                      </div>
                    </div>
                  );
                })}
              </Panel>
            ) : null}

            {serviceTab === 'return' && activeStep === 2 ? (
            <Panel title="Refund Balance Calculation" icon={CircleDollarSign}>
              <div className="space-y-2 text-sm">
                <MoneyRow label="Item Return Value" value={refund.itemReturnValue} />
                <MoneyRow label="Protection Plan Cancellation Credit" value={refund.protectionCredit} credit />
                <MoneyRow label="Accessory Return Value" value={refund.accessoryReturnValue} />
                <MoneyRow label="Promotion Reversal" value={refund.promotionReversal} deduction />
                <MoneyRow label="Discount Allocation" value={refund.discountAllocation} deduction />
                <MoneyRow label="Restocking Fee" value={refund.restockingFee} deduction />
                <MoneyRow label="Damage Deduction" value={refund.damageDeduction} deduction />
                <MoneyRow label="Non-Refundable Charges" value={refund.nonRefundableCharges} deduction />
                <MoneyRow label="Tax Adjustment" value={refund.taxAdjustment} credit />
                <div className="flex items-center justify-between border-t border-[#E5E5E5] pt-3 text-base font-semibold">
                  <span>Final Refund Amount</span>
                  <span className="text-xl text-[#285DE1]">{formatCurrency(refund.finalRefund)}</span>
                </div>
              </div>
              {refund.restockingFee > 0 ? (
                <div className="mt-3 rounded-[8px] bg-[#FFFBEB] p-2.5 text-xs text-[#92400E]">
                  Open-box restocking fee applied under the standard-return policy.
                </div>
              ) : null}
            </Panel>
            ) : serviceTab !== 'return'
              && ((serviceTab === 'repair' && activeStep === 2) || (serviceTab === 'warranty' && activeStep === 2)) ? (
              <Panel title={serviceTab === 'repair' ? 'Service Routing' : 'Coverage Decision'} icon={serviceTab === 'repair' ? Wrench : ShieldCheck}>
                {serviceTab === 'repair' ? (
                  <div className="space-y-5">
                    <div>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Send to</div>
                      <div className="grid gap-2 sm:grid-cols-3">
                        {([
                          ['branch', 'Branch diagnostics', 'Fast local assessment'],
                          ['central', 'Central repair depot', 'Specialist workshop'],
                          ['manufacturer', 'Manufacturer service', 'Authorized vendor route'],
                        ] as [RepairRoute, string, string][]).map(([value, label, detail]) => (
                          <Button
                            key={value}
                            type="button"
                            variant="outline"
                            onClick={() => setRepairRoute(value)}
                            className={`h-auto min-h-16 items-start justify-start whitespace-normal rounded-[10px] p-3 text-left ${
                              repairRoute === value ? 'border-[#285DE1] bg-[#E9F4FC] text-[#1747B8] ring-1 ring-[#285DE1]' : ''
                            }`}
                          >
                            <span>
                              <span className="flex items-center gap-1.5 text-xs font-bold">
                                {repairRoute === value ? <CheckCircle2 size={15} aria-hidden="true" /> : null}
                                {label}
                              </span>
                              <span className="mt-1 block text-[11px] font-normal text-[#4D4D4D]">{detail}</span>
                            </span>
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Priority</div>
                        <div className="grid grid-cols-2 gap-2">
                          {([
                            ['standard', 'Standard'],
                            ['urgent', 'Urgent'],
                          ] as [RepairPriority, string][]).map(([value, label]) => (
                            <Button
                              key={value}
                              type="button"
                              variant="outline"
                              onClick={() => setRepairPriority(value)}
                              className={`h-11 rounded-[10px] ${
                                repairPriority === value
                                  ? value === 'urgent'
                                    ? 'border-[#FC4646] bg-[#FFF1F2] text-[#BE123C] ring-1 ring-[#FC4646]'
                                    : 'border-[#285DE1] bg-[#E9F4FC] text-[#1747B8] ring-1 ring-[#285DE1]'
                                  : ''
                              }`}
                            >
                              {repairPriority === value ? <Check size={14} aria-hidden="true" /> : null}
                              {label}
                            </Button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="repair-turnaround">Initial assessment target</Label>
                        <Select value={repairTurnaround} onValueChange={setRepairTurnaround}>
                          <SelectTrigger id="repair-turnaround" className="mt-2 h-11">
                            <SelectValue placeholder="Choose turnaround" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="same-day">Same-day assessment</SelectItem>
                            <SelectItem value="1-2-days">1–2 business days</SelectItem>
                            <SelectItem value="3-5-days">3–5 business days</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid gap-3 rounded-[10px] bg-[#F5F5F5] p-3 sm:grid-cols-2">
                      <InfoTile label="Customer charge" value="Pending diagnosis and approval" />
                      <InfoTile label="Selected device" value={selectedItems[0]?.productName ?? 'No device selected'} />
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <InfoTile
                      label="Intake route"
                      value={selectedItems.some((item) => item.protectionPlan) ? 'Protection plan claim' : 'Manufacturer warranty review'}
                    />
                    <InfoTile label="Next decision" value="Repair, replacement, or manufacturer escalation" />
                    <InfoTile label="Customer charge" value={formatCurrency(0)} />
                    <InfoTile label="Selected device" value={selectedItems[0]?.productName ?? 'Select one purchased item'} />
                  </div>
                )}
                {serviceTab === 'warranty' ? (
                  <div className="mt-4 border-t border-[#E5E5E5] pt-4">
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Choose resolution</div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {([
                        ['repair', 'Repair under warranty'],
                        ['replace', 'Replace under warranty'],
                        ['manufacturer', 'Escalate to manufacturer'],
                      ] as [WarrantyResolution, string][]).map(([value, label]) => (
                        <Button
                          key={value}
                          type="button"
                          variant="outline"
                          onClick={() => setWarrantyResolution(value)}
                          className={`h-auto min-h-12 whitespace-normal rounded-[10px] px-3 py-2 text-left text-xs ${
                            warrantyResolution === value ? 'border-[#285DE1] bg-[#E9F4FC] text-[#285DE1]' : ''
                          }`}
                        >
                          {label}
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </Panel>
            ) : null}

            {serviceTab === 'return' && activeStep === 2 ? (
              <Panel title="Refund Destination" icon={CircleDollarSign}>
                <div className="space-y-2">
                  <DestinationOption
                    selected={refundDestination === 'original-card'}
                    label="Return to Original Card"
                    detail={transaction.maskedPayment}
                    disabled={outsideWindow}
                    disabledReason={outsideWindow ? 'Unavailable outside the standard return window.' : undefined}
                    onClick={() => setRefundDestination('original-card')}
                  />
                  <DestinationOption
                    selected={refundDestination === 'store-credit'}
                    label="DGLAND Store Credit"
                    detail="Issued immediately to the customer account"
                    onClick={() => setRefundDestination('store-credit')}
                  />
                  <DestinationOption
                    selected={refundDestination === 'exchange'}
                    label="Even-Value Exchange"
                    detail="Apply eligible value to a replacement item"
                    onClick={() => {
                      setRefundDestination('exchange');
                      setReturnType('exchange');
                    }}
                  />
                  {transaction.paymentMethod === 'Cash' ? (
                    <DestinationOption
                      selected={refundDestination === 'cash'}
                      label="Cash Refund"
                      detail="Original transaction was paid in cash"
                      onClick={() => setRefundDestination('cash')}
                    />
                  ) : null}
                </div>
              </Panel>
            ) : null}

            {activeStep === finalStep && !existingRepair ? (
            <Panel title={`${serviceTabLabels[serviceTab]} Review`} icon={FileCheck2}>
              {serviceTab === 'repair' ? (
                <div className="mb-4 grid gap-2 rounded-[12px] border border-[#C7D9EC] bg-[#F7FAFD] p-3 sm:grid-cols-2">
                  <InfoTile label="Issue" value={repairIssueCategory || 'Not selected'} />
                  <InfoTile
                    label="Physical condition"
                    value={repairPhysicalCondition ? repairConditionConfig[repairPhysicalCondition].title : 'Not recorded'}
                  />
                  <InfoTile
                    label="Route"
                    value={repairRouteLabel}
                  />
                  <InfoTile
                    label="Priority / assessment"
                    value={`${repairPriority || 'Not selected'} · ${repairTurnaround
                      ? repairTurnaround === 'same-day'
                        ? 'Same day'
                        : repairTurnaround === '1-2-days'
                          ? '1–2 business days'
                          : '3–5 business days'
                      : 'No target'}`}
                  />
                  <InfoTile
                    label="Items received"
                    value={[
                      accessories.device && 'Device',
                      accessories.chargingCable && 'Charging cable',
                      accessories.retailBox && 'Retail box',
                    ].filter(Boolean).join(', ') || 'None recorded'}
                  />
                  <InfoTile label="Estimate" value="Pending diagnosis and customer approval" />
                </div>
              ) : null}
              <div className="space-y-2">
                {validations.map((item) => <ValidationRow key={item.label} {...item} />)}
              </div>
              <div className={`mt-3 rounded-[9px] p-2.5 text-xs font-medium ${
                validationReady ? 'bg-[#E5FFFE] text-[#047857]' : 'bg-[#FFFBEB] text-[#92400E]'
              }`}>
                {actionLockMessage}
              </div>
            </Panel>
            ) : null}

          </div>
        </div>

        {!existingRepair && activeStep < finalStep ? (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E5E5E5] bg-white p-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveStep((current) => Math.max(0, current - 1))}
              disabled={activeStep === 0}
              className="gap-2"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back
            </Button>
            <div className="text-xs text-[#4D4D4D]">
              Step {activeStep + 1} of {workflowSteps.length} · {workflowSteps[activeStep]}
            </div>
            <Button
              type="button"
              onClick={() => setActiveStep((current) => Math.min(finalStep, current + 1))}
              disabled={!canAdvanceStep}
              className="gap-2 bg-[#285DE1] text-white hover:bg-[#1F4FC5]"
            >
              Continue to {workflowSteps[activeStep + 1]}
              <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </section>
        ) : null}

        {activeStep === finalStep || existingRepair ? (
        <OperationalActionBar actionsAlign="start">
          <ActionButton
            shortcut="F5"
            label={existingRepair ? `Update Repair ${existingRepair.id}` : primaryActionLabel}
            icon={serviceTab === 'return' ? CircleDollarSign : serviceTab === 'repair' ? Wrench : ShieldCheck}
            onClick={() => existingRepair
              ? setFeedback(`Repair ${existingRepair.id} is ready for a status update.`)
              : processReturn()}
            disabled={(!existingRepair && !validationReady) || workflowStatus === 'Processing'}
            primary
          />
          <ActionButton
            shortcut="F6"
            label={existingRepair ? 'Contact Customer' : 'Manager Review'}
            icon={existingRepair ? ShieldCheck : LockKeyhole}
            onClick={() => existingRepair
              ? setFeedback(`Customer contact action opened for repair ${existingRepair.id}.`)
              : requestManagerReview()}
            disabled={!existingRepair && !managerRequired}
          />
          <ActionButton shortcut="F9" label={serviceTab !== 'return' || conditionGrade === 'C' ? 'Print Route Tag' : 'Print Summary'} icon={Printer} onClick={() => setPrintType(serviceTab !== 'return' || conditionGrade === 'C' ? 'route-tag' : 'summary')} disabled={!transaction} />
          <ActionButton shortcut="F8" label="Cancel" icon={RotateCcw} onClick={() => setCancelDialogOpen(true)} disabled={!transaction} />
        </OperationalActionBar>
        ) : null}
        </>
      ) : null}

      <Dialog open={managerDialogOpen} onOpenChange={setManagerDialogOpen}>
        <DialogContent className="border-[#E5E5E5] bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Manager Review Required</DialogTitle>
            <DialogDescription>
              Record an auditable policy override before this workflow can continue.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 rounded-[10px] bg-[#F5F5F5] p-3 text-sm">
            <InfoTile label="Requested by" value="Zahra Kohan · Returns Operator" />
            <InfoTile label="Refund amount" value={formatCurrency(refund.finalRefund)} />
            <InfoTile label="Permission level" value="Store Manager" />
            <InfoTile label="Policy reasons" value={managerReasons.join(', ') || 'Manual review'} />
          </div>
          <div>
            <Label htmlFor="manager-reason">Review reason</Label>
            <Textarea id="manager-reason" value={managerReason} onChange={(event) => setManagerReason(event.target.value)} className="mt-2 min-h-20" />
          </div>
          <div>
            <Label htmlFor="manager-code">Manager authorization code</Label>
            <Input id="manager-code" type="password" inputMode="numeric" value={managerCode} onChange={(event) => setManagerCode(event.target.value)} placeholder="Enter manager code" className="mt-2" />
            <DemoHint label="Manager authorization code" value={DEMO_MANAGER_PIN} className="mt-2" />
          </div>
          <div>
            <Label htmlFor="manager-notes">Internal notes</Label>
            <Textarea id="manager-notes" value={managerNotes} onChange={(event) => setManagerNotes(event.target.value)} className="mt-2 min-h-16" />
          </div>
          {managerError ? <div className="rounded-[9px] bg-[#FFF1F2] p-3 text-sm text-[#BE123C]" role="alert">{managerError}</div> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setManagerDialogOpen(false)}>Cancel</Button>
            <Button type="button" onClick={approveManagerReview} className="bg-[#285DE1] text-white hover:bg-[#1F4FC5]">Authorize Override</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="border-[#E5E5E5] bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel this service workflow?</DialogTitle>
            <DialogDescription>All current selections, verification results, and calculations will be cleared.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCancelDialogOpen(false)}>Keep Working</Button>
            <Button type="button" onClick={resetWorkflow} className="bg-[#FC4646] text-white hover:bg-[#DC2626]">Cancel Workflow</Button>
          </div>
        </DialogContent>
      </Dialog>

      {transaction ? (
        <PrintDialog
          type={printType}
          onClose={() => setPrintType(null)}
          transaction={transaction}
          selectedItems={selectedItems}
          reason={serviceTab === 'repair' ? repairIssueCategory : returnReason}
          conditionGrade={conditionGrade}
          physicalCondition={repairPhysicalCondition ? repairConditionConfig[repairPhysicalCondition].title : ''}
          refund={refund}
          destination={serviceTab === 'return'
            ? getDestinationLabel(refundDestination, transaction)
            : serviceTab === 'repair'
              ? repairRouteLabel
              : 'Warranty service'}
          reference={completionReference ?? 'DRAFT'}
          issue={reportedIssue}
        />
      ) : null}
    </div>
  );
}

function PageHeader({ branch, workflowStatus }: { branch: string; workflowStatus: WorkflowStatus }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="text-2xl font-semibold text-[#1E1E1E]">After-Sales Service</div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#4D4D4D]">
          <span>Register 03</span>
          <span>Operator: Zahra Kohan</span>
          <span>Branch: {branch}</span>
          <span>Business date: Dec 24, 2021</span>
        </div>
      </div>
      <Badge className={`gap-1.5 border-0 px-3 py-1.5 ${statusClassName(workflowStatus)}`}>
        {workflowStatus === 'Searching' || workflowStatus === 'Processing'
          ? <RefreshCw size={13} className="animate-spin" aria-hidden="true" />
          : workflowStatus === 'Completed'
            ? <CheckCircle2 size={13} aria-hidden="true" />
            : <Clock3 size={13} aria-hidden="true" />}
        {workflowStatus}
      </Badge>
    </div>
  );
}

function ExistingRepairTracker({ repair }: { repair: Repair }) {
  const stages = ['Received', 'Diagnostics', 'Repair', 'Quality Check', 'Ready'];
  const currentStage = repair.status === 'Ready' || repair.status === 'Completed' || repair.progress >= 100
    ? 4
    : repair.progress >= 80
      ? 3
      : repair.progress >= 30
        ? 2
        : repair.progress >= 15
          ? 1
          : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-lg font-semibold text-[#1E1E1E]">{repair.deviceType}</div>
          <div className="mt-1 text-sm text-[#4D4D4D]">{repair.issue}</div>
          <div className="mt-1 font-mono text-xs text-[#4D4D4D]">S/N {repair.serialNumber}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge className={`border-0 ${statusClassName(repair.status === 'Ready' ? 'Completed' : 'Pending')}`}>
            {repair.status}
          </Badge>
          <Badge className={`border-0 ${repair.priority === 'Urgent' ? 'bg-[#FFF1F2] text-[#BE123C]' : 'bg-[#F5F5F5] text-[#4D4D4D]'}`}>
            {repair.priority} priority
          </Badge>
        </div>
      </div>

      <div className="rounded-[12px] border border-[#C7D9EC] bg-[#F7FAFD] p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-wide text-[#4D4D4D]">Repair progress</span>
          <span className="font-semibold text-[#285DE1]">{repair.progress}%</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
          <div className="h-full rounded-full bg-[#285DE1]" style={{ width: `${repair.progress}%` }} />
        </div>
        <div className="mt-4 grid grid-cols-5 gap-1">
          {stages.map((stage, index) => {
            const complete = index < currentStage || currentStage === 4;
            const active = index === currentStage && currentStage < 4;
            return (
              <div key={stage} className="min-w-0 text-center">
                <div className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full border text-xs ${
                  complete
                    ? 'border-[#00A69E] bg-[#00A69E] text-white'
                    : active
                      ? 'border-[#285DE1] bg-white text-[#285DE1] ring-4 ring-[#285DE1]/10'
                      : 'border-[#CFCFCF] bg-white text-[#808080]'
                }`}>
                  {complete ? <Check size={14} aria-hidden="true" /> : index + 1}
                </div>
                <div className={`mt-2 truncate text-[10px] font-semibold ${
                  complete ? 'text-[#047857]' : active ? 'text-[#285DE1]' : 'text-[#808080]'
                }`}>
                  {stage}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryTile label="Technician" value={repair.technician} />
        <SummaryTile label="Received" value={repair.receivedDate} />
        <SummaryTile label="Estimated completion" value={repair.estimatedCompletion} />
        <SummaryTile label="Warranty" value={`${repair.warrantyStatus} · ${repair.warrantyExpiryDate}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[12px] border border-[#E5E5E5] p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Parts & work</div>
          <div className="mt-3 space-y-2">
            {repair.partsNeeded.map((part) => (
              <div key={part.name} className="flex items-center justify-between gap-3 rounded-[8px] bg-[#F5F5F5] p-2.5 text-sm">
                <span className="font-medium text-[#1E1E1E]">{part.name}</span>
                <Badge className={`border-0 ${
                  part.status === 'In Stock'
                    ? 'bg-[#E5FFFE] text-[#047857]'
                    : 'bg-[#FFFBEB] text-[#92400E]'
                }`}>
                  {part.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[12px] border border-[#E5E5E5] p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Estimate & payment</div>
          <div className="mt-3 space-y-2 text-sm">
            <MoneyRow label="Parts" value={repair.partsCost} />
            <MoneyRow label="Labor" value={repair.laborCost} />
            <MoneyRow label="Current estimate" value={repair.cost} />
            <div className="flex items-center justify-between border-t border-[#E5E5E5] pt-2">
              <span className="text-[#4D4D4D]">Payment</span>
              <Badge className={`border-0 ${repair.paymentStatus === 'Paid' ? 'bg-[#E5FFFE] text-[#047857]' : 'bg-[#FFFBEB] text-[#92400E]'}`}>
                {repair.paymentStatus}
                {repair.depositAmount ? ` · ${formatCurrency(repair.depositAmount)} deposit` : ''}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-[12px] bg-[#F5F5F5] p-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">Customer communication</div>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <AuditValue label="Customer promise" value={repair.customerPromise} />
          <AuditValue label="Last contact" value={repair.lastCustomerContact} />
          <AuditValue label="Next update" value={repair.nextCustomerUpdate} />
        </div>
      </div>

      <div className="rounded-[9px] bg-[#FFFBEB] p-3 text-xs text-[#92400E]">
        This device already has repair {repair.id}. Continue this job instead of creating a duplicate intake.
      </div>
    </div>
  );
}

function WorkflowStepper({ steps, activeStep }: { steps: string[]; activeStep: number }) {
  return (
    <nav className="rounded-[14px] border border-[#E5E5E5] bg-white px-4 py-3" aria-label="Service workflow progress">
      <ol className="grid grid-cols-4 gap-2">
        {steps.map((step, index) => {
          const complete = index < activeStep;
          const active = index === activeStep;
          return (
            <li key={step} className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  complete
                    ? 'bg-[#00A69E] text-white'
                    : active
                      ? 'bg-[#285DE1] text-white'
                      : 'bg-[#F5F5F5] text-[#808080]'
                }`}>
                  {complete ? <Check size={14} aria-hidden="true" /> : index + 1}
                </span>
                <span className={`truncate text-xs font-semibold ${
                  active ? 'text-[#285DE1]' : complete ? 'text-[#047857]' : 'text-[#808080]'
                }`}>
                  {step}
                </span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#E5E5E5]">
                <div className={`h-full rounded-full ${complete || active ? 'w-full bg-[#285DE1]' : 'w-0'}`} />
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function ServiceTabs({
  activeTab,
  onChange,
  transaction,
  selectedItems,
  windowStatus,
}: {
  activeTab: ServiceTab;
  onChange: (tab: ServiceTab) => void;
  transaction: ReturnTransaction | null;
  selectedItems: ReturnLineItem[];
  windowStatus: string;
}) {
  const selectedItem = selectedItems[0];
  const tabs: {
    id: ServiceTab;
    icon: typeof Search;
    status: string;
    tone: string;
  }[] = [
    {
      id: 'return',
      icon: RotateCcw,
      status: !transaction ? 'Search purchase' : windowStatus === 'Outside Return Window' ? 'Review required' : 'Eligible',
      tone: !transaction ? 'text-[#4D4D4D]' : windowStatus === 'Outside Return Window' ? 'text-[#92400E]' : 'text-[#047857]',
    },
    {
      id: 'repair',
      icon: Wrench,
      status: selectedItem ? 'Available' : 'Search device',
      tone: selectedItem ? 'text-[#285DE1]' : 'text-[#4D4D4D]',
    },
    {
      id: 'warranty',
      icon: ShieldCheck,
      status: !transaction ? 'Search purchase' : selectedItem?.protectionPlan ? 'Coverage found' : 'Verify coverage',
      tone: !transaction ? 'text-[#4D4D4D]' : selectedItem?.protectionPlan ? 'text-[#047857]' : 'text-[#92400E]',
    },
  ];

  return (
    <section className="workspace-panel rounded-[16px] border border-[#E5E5E5] bg-white p-3">
      <div className="mb-3 px-1 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">
        {selectedItem
          ? `Service for ${selectedItem.productName}`
          : transaction
            ? `Choose service for ${transaction.invoiceNumber}`
            : 'Choose a service workflow'}
      </div>
      <div
        className="flex w-full gap-1 overflow-x-auto rounded-full bg-[#E8F0F8] p-1"
        role="tablist"
        aria-label="After-sales service type"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <Button
              key={tab.id}
              type="button"
              variant="outline"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={`h-10 min-w-max flex-1 justify-center gap-2 rounded-full border-0 px-4 text-xs font-semibold focus-visible:ring-[#285DE1] ${
                active
                  ? 'bg-white text-[#285DE1] shadow-sm hover:bg-white hover:text-[#285DE1]'
                  : 'bg-transparent text-[#4D4D4D] hover:bg-white/60 hover:text-[#1E1E1E]'
              }`}
            >
              <Icon size={16} className="shrink-0" aria-hidden="true" />
              <span>{serviceTabLabels[tab.id]}</span>
              <span className={`font-medium ${tab.tone}`}>{tab.status}</span>
            </Button>
          );
        })}
      </div>
      {transaction && !selectedItem ? (
        <div className="mt-2 rounded-[8px] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
          Select a purchased item above before completing a service workflow.
        </div>
      ) : null}
    </section>
  );
}

function Panel({ title, icon: Icon, children }: { title: string; icon: typeof Search; children: React.ReactNode }) {
  return (
    <section className="workspace-panel rounded-[16px] border border-[#E5E5E5] bg-white p-5">
      <div className="mb-4 flex items-center gap-2">
        <Icon size={17} className="text-[#285DE1]" aria-hidden="true" />
        <div className="font-semibold text-[#1E1E1E]">{title}</div>
      </div>
      {children}
    </section>
  );
}

function AuditValue({ label, value, status = false, emphasis = false }: { label: string; value: string; status?: boolean; emphasis?: boolean }) {
  return (
    <div>
      <div className="text-xs text-[#4D4D4D]">{label}</div>
      {status ? (
        <Badge className={`mt-1 border-0 ${statusClassName(value)}`}>{value}</Badge>
      ) : (
        <div className={`mt-1 text-sm font-semibold ${emphasis ? 'text-[#285DE1]' : 'text-[#1E1E1E]'}`}>{value}</div>
      )}
    </div>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[8px] bg-white p-2.5">
      <div className="text-[10px] uppercase tracking-wide text-[#4D4D4D]">{label}</div>
      <div className="mt-1 text-xs font-semibold text-[#1E1E1E]">{value}</div>
    </div>
  );
}

function EmptyState({ loading, title, description }: { loading: boolean; title: string; description: string }) {
  return (
    <section className="flex min-h-80 flex-col items-center justify-center rounded-[16px] border border-dashed border-[#CFCFCF] bg-[#FAFAFA] p-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E9F4FC] text-[#285DE1]">
        {loading ? <RefreshCw size={28} className="animate-spin" aria-hidden="true" /> : <FileSearch size={28} aria-hidden="true" />}
      </div>
      <div className="mt-4 text-lg font-semibold text-[#1E1E1E]">{title}</div>
      <div className="mt-1 max-w-md text-sm text-[#4D4D4D]">{description}</div>
      {!loading ? (
        <DemoHint label="Works with the currently selected service tab" value="DEMO" className="mt-5" />
      ) : null}
    </section>
  );
}

function StateMessage({ tone, title, description, actionLabel, onAction }: { tone: 'warning' | 'danger'; title: string; description: string; actionLabel: string; onAction: () => void }) {
  return (
    <section className={`rounded-[16px] border p-6 ${tone === 'warning' ? 'border-[#FDE68A] bg-[#FFFBEB]' : 'border-[#FECACA] bg-[#FFF8F8]'}`}>
      <div className="flex items-start gap-3">
        <AlertCircle size={22} className={tone === 'warning' ? 'text-[#92400E]' : 'text-[#BE123C]'} aria-hidden="true" />
        <div className="flex-1">
          <div className="font-semibold text-[#1E1E1E]">{title}</div>
          <div className="mt-1 text-sm text-[#4D4D4D]">{description}</div>
          <Button type="button" size="sm" variant="outline" onClick={onAction} className="mt-4">{actionLabel}</Button>
        </div>
      </div>
    </section>
  );
}

function CheckRow({ label, checked, onCheckedChange }: { label: string; checked: boolean; onCheckedChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-[#1E1E1E]">
      <Checkbox checked={checked} onCheckedChange={(value) => onCheckedChange(Boolean(value))} />
      {label}
    </label>
  );
}

function MoneyRow({ label, value, deduction = false, credit = false }: { label: string; value: number; deduction?: boolean; credit?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[#4D4D4D]">{label}</span>
      <span className={`font-semibold ${deduction && value > 0 ? 'text-[#BE123C]' : credit && value > 0 ? 'text-[#047857]' : 'text-[#1E1E1E]'}`}>
        {deduction && value > 0 ? '−' : credit && value > 0 ? '+' : ''}{formatCurrency(value)}
      </span>
    </div>
  );
}

function DestinationOption({ selected, label, detail, disabled = false, disabledReason, onClick }: { selected: boolean; label: string; detail: string; disabled?: boolean; disabledReason?: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      disabled={disabled}
      className={`h-auto w-full justify-start rounded-[10px] p-3 text-left ${selected ? 'border-[#285DE1] bg-[#E9F4FC]' : ''}`}
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#CFCFCF]">
        {selected ? <span className="h-2.5 w-2.5 rounded-full bg-[#285DE1]" /> : null}
      </span>
      <span>
        <span className="block text-sm font-semibold text-[#1E1E1E]">{label}</span>
        <span className="mt-1 block text-xs font-normal text-[#4D4D4D]">{disabledReason ?? detail}</span>
      </span>
    </Button>
  );
}

function ValidationRow({ label, state }: { label: string; state: ValidationState }) {
  const Icon = state === 'Passed' ? CheckCircle2 : state === 'Failed' ? XCircle : state === 'Review Required' ? TriangleAlert : Clock3;
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-[#4D4D4D]">{label}</span>
      <span className={`flex items-center gap-1.5 font-semibold ${
        state === 'Passed' ? 'text-[#047857]' : state === 'Failed' ? 'text-[#BE123C]' : state === 'Review Required' ? 'text-[#92400E]' : 'text-[#285DE1]'
      }`}>
        <Icon size={13} aria-hidden="true" /> {state}
      </span>
    </div>
  );
}

function Shortcut({ children }: { children: string }) {
  return <span className="rounded-[5px] border border-current/20 px-1.5 py-0.5 font-mono text-[10px]">{children}</span>;
}

function ActionButton({ shortcut, label, icon: Icon, onClick, disabled, primary = false }: { shortcut: string; label: string; icon: typeof Search; onClick: () => void; disabled: boolean; primary?: boolean }) {
  return (
    <Button
      type="button"
      size="sm"
      variant={primary ? 'default' : 'outline'}
      onClick={onClick}
      disabled={disabled}
      className={primary ? 'h-auto justify-between gap-2 bg-[#285DE1] text-white hover:bg-[#1F4FC5]' : 'h-auto justify-between gap-2'}
    >
      <span className="flex items-center gap-2"><Icon size={15} aria-hidden="true" /> {label}</span>
      <Shortcut>{shortcut}</Shortcut>
    </Button>
  );
}

function SummaryTile({ label, value, emphasis = false }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div className="rounded-[10px] bg-[#F5F5F5] p-3">
      <div className="text-xs text-[#4D4D4D]">{label}</div>
      <div className={`mt-1 text-sm font-semibold ${emphasis ? 'text-[#285DE1]' : 'text-[#1E1E1E]'}`}>{value}</div>
    </div>
  );
}

function getDestinationLabel(value: string, transaction: ReturnTransaction) {
  if (value === 'original-card') return transaction.maskedPayment;
  if (value === 'store-credit') return 'DGLAND Store Credit';
  if (value === 'exchange') return 'Even-Value Exchange';
  if (value === 'cash') return 'Cash Refund';
  return 'Not selected';
}

type RefundSummary = {
  itemReturnValue: number;
  protectionCredit: number;
  accessoryReturnValue: number;
  promotionReversal: number;
  discountAllocation: number;
  restockingFee: number;
  damageDeduction: number;
  nonRefundableCharges: number;
  taxAdjustment: number;
  finalRefund: number;
};

function PrintDialog({
  type,
  onClose,
  transaction,
  selectedItems,
  reason,
  conditionGrade,
  physicalCondition,
  refund,
  destination,
  reference,
  issue,
}: {
  type: PrintType | null;
  onClose: () => void;
  transaction: ReturnTransaction;
  selectedItems: ReturnLineItem[];
  reason: string;
  conditionGrade: ConditionGrade | null;
  physicalCondition: string;
  refund: RefundSummary;
  destination: string;
  reference: string;
  issue: string;
}) {
  return (
    <Dialog open={Boolean(type)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-[#E5E5E5] bg-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{type === 'route-tag' ? 'Defective Route Tag Preview' : 'Return Summary Preview'}</DialogTitle>
          <DialogDescription>Print simulation only. No physical printer job has been sent.</DialogDescription>
        </DialogHeader>
        {type === 'route-tag' ? (
          <div className="space-y-3 rounded-[12px] border-2 border-dashed border-[#1E1E1E] p-4 font-mono text-sm">
            <div className="text-center text-lg font-bold">DGLAND SERVICE ROUTE</div>
            <div>REF: {reference}</div>
            <div>PRODUCT: {selectedItems[0]?.productName ?? 'No item selected'}</div>
            <div>SKU: {selectedItems[0]?.sku ?? '—'}</div>
            <div>SERIAL/IMEI: {selectedItems[0]?.imei ?? selectedItems[0]?.serialNumber ?? '—'}</div>
            <div>FAULT: {issue || reason || 'Pending diagnosis'}</div>
            <div>CONDITION: {physicalCondition || (conditionGrade ? conditionConfig[conditionGrade].title : 'Not graded')}</div>
            <div>DESTINATION: {destination || (conditionGrade ? conditionConfig[conditionGrade].route : 'Manager review')}</div>
            <div className="border-t border-[#1E1E1E] pt-3 text-center tracking-[0.35em]">*{reference.replace(/-/g, '')}*</div>
          </div>
        ) : (
          <div className="space-y-3 rounded-[12px] bg-[#F5F5F5] p-4 text-sm">
            <AuditValue label="Return reference" value={reference} />
            <AuditValue label="Original invoice" value={transaction.invoiceNumber} />
            <AuditValue label="Customer" value={transaction.customerName} />
            <AuditValue label="Selected items" value={selectedItems.map((item) => item.productName).join(', ') || 'None'} />
            <AuditValue label="Reason / condition" value={`${reason || 'Not selected'} · ${physicalCondition || (conditionGrade ? conditionConfig[conditionGrade].title : 'Not graded')}`} />
            <AuditValue label="Refund destination" value={destination} />
            <AuditValue label="Final refund" value={formatCurrency(refund.finalRefund)} emphasis />
            <AuditValue label="Operator / date" value="Zahra Kohan · Dec 24, 2021" />
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Close</Button>
          <Button type="button" onClick={onClose} className="bg-[#285DE1] text-white hover:bg-[#1F4FC5]">
            <Printer size={16} aria-hidden="true" /> Print
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
