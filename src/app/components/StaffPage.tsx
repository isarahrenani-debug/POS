import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  KeyRound,
  LockKeyhole,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  ShoppingCart,
  Star,
  UserRound,
} from 'lucide-react';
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
import { Input } from './ui/input';
import { Label } from './ui/label';
import { DemoHint } from './DemoHint';

interface StaffMember {
  id: string;
  employeeCode: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  salesThisMonth: number;
  target: number;
  performance: number;
  status: 'on-duty' | 'off-duty' | 'on-break';
  shiftStart: string;
  shiftEnd: string;
  clockInTime: string;
  transactionsHandled: number;
  customerRating: number;
  commissionEarned: number;
  accessLevel: 'Admin' | 'Manager' | 'Cashier' | 'Sales Associate';
  permissions: string[];
  attendanceRate: number;
  punctuality: number;
  daysOffRemaining: number;
}

const staffMembers: StaffMember[] = [
  {
    id: 's1',
    employeeCode: 'EMP-1042',
    name: 'Zahra Kohan',
    role: 'Cashier',
    email: 'zahra.kohan@store.com',
    phone: '(555) 111-2222',
    salesThisMonth: 45600,
    target: 50000,
    performance: 91.2,
    status: 'on-duty',
    shiftStart: '9:00 AM',
    shiftEnd: '5:00 PM',
    clockInTime: '8:55 AM',
    transactionsHandled: 234,
    customerRating: 4.8,
    commissionEarned: 1824,
    accessLevel: 'Cashier',
    permissions: ['Process Sales', 'View Inventory', 'Handle Returns'],
    attendanceRate: 98,
    punctuality: 96,
    daysOffRemaining: 12,
  },
  {
    id: 's2',
    employeeCode: 'EMP-1178',
    name: 'Arman Mohammadi',
    role: 'Technician',
    email: 'arman.m@store.com',
    phone: '(555) 222-3333',
    salesThisMonth: 12800,
    target: 15000,
    performance: 85.3,
    status: 'on-break',
    shiftStart: '10:00 AM',
    shiftEnd: '6:00 PM',
    clockInTime: '9:58 AM',
    transactionsHandled: 89,
    customerRating: 4.9,
    commissionEarned: 512,
    accessLevel: 'Sales Associate',
    permissions: ['Process Sales', 'Manage Repairs', 'View Reports'],
    attendanceRate: 95,
    punctuality: 92,
    daysOffRemaining: 8,
  },
  {
    id: 's3',
    employeeCode: 'MGR-1003',
    name: 'Niloofar Ahmadi',
    role: 'Store Manager',
    email: 'niloofar.a@store.com',
    phone: '(555) 333-4444',
    salesThisMonth: 14200,
    target: 15000,
    performance: 94.7,
    status: 'on-duty',
    shiftStart: '8:00 AM',
    shiftEnd: '4:00 PM',
    clockInTime: '7:55 AM',
    transactionsHandled: 156,
    customerRating: 4.7,
    commissionEarned: 710,
    accessLevel: 'Manager',
    permissions: ['All Access', 'Manage Staff', 'View Analytics', 'Process Refunds'],
    attendanceRate: 99,
    punctuality: 98,
    daysOffRemaining: 15,
  },
  {
    id: 's4',
    employeeCode: 'EMP-1225',
    name: 'Reza Karimi',
    role: 'Sales Associate',
    email: 'reza.k@store.com',
    phone: '(555) 444-5555',
    salesThisMonth: 38900,
    target: 40000,
    performance: 97.3,
    status: 'off-duty',
    shiftStart: '1:00 PM',
    shiftEnd: '9:00 PM',
    clockInTime: '—',
    transactionsHandled: 198,
    customerRating: 4.9,
    commissionEarned: 1556,
    accessLevel: 'Sales Associate',
    permissions: ['Process Sales', 'View Inventory', 'Customer Service'],
    attendanceRate: 97,
    punctuality: 94,
    daysOffRemaining: 10,
  },
];

const statusStyles = {
  'on-duty': { label: 'On Duty', className: 'bg-[#E5FFFE] text-[#047857]' },
  'on-break': { label: 'On Break', className: 'bg-[#FEF3C7] text-[#92400E]' },
  'off-duty': { label: 'Off Duty', className: 'bg-[#F0F0F0] text-[#4D4D4D]' },
};

export function StaffPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSubmitted, setSearchSubmitted] = useState(false);
  const [authorizationTarget, setAuthorizationTarget] = useState<StaffMember | null>(null);
  const [authorizedStaff, setAuthorizedStaff] = useState<StaffMember | null>(null);
  const [managerPin, setManagerPin] = useState('');
  const [authorizationError, setAuthorizationError] = useState<string | null>(null);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!searchSubmitted || !normalizedSearch) return [];
    return staffMembers.filter(
      (staff) =>
        staff.name.toLowerCase().includes(normalizedSearch)
        || staff.employeeCode.toLowerCase() === normalizedSearch,
    );
  }, [normalizedSearch, searchSubmitted]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setAuthorizedStaff(null);
    setAuthorizationTarget(null);
    setSearchSubmitted(true);
  };

  const requestAccess = (staff: StaffMember) => {
    setManagerPin('');
    setAuthorizationError(null);
    setAuthorizationTarget(staff);
  };

  const closeAuthorization = () => {
    setAuthorizationTarget(null);
    setManagerPin('');
    setAuthorizationError(null);
  };

  const authorizeProfile = (event: FormEvent) => {
    event.preventDefault();
    if (!authorizationTarget) return;
    if (managerPin !== DEMO_MANAGER_PIN) {
      setAuthorizationError('Incorrect manager PIN. Ask an authorized store manager to try again.');
      return;
    }
    setAuthorizedStaff(authorizationTarget);
    closeAuthorization();
  };

  const clearProfile = () => {
    setAuthorizedStaff(null);
    setSearchQuery('');
    setSearchSubmitted(false);
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge className="mb-2 gap-1.5 border-0 bg-[#E9F4FC] text-[#285DE1]">
            <ShieldCheck size={14} aria-hidden="true" />
            Store Manager Access
          </Badge>
          <h1 className="text-2xl font-semibold text-[#1E1E1E]">Staff Profile Lookup</h1>
          <p className="mt-1 text-sm text-[#4D4D4D]">
            Search for one employee. Full personnel information requires manager authorization.
          </p>
        </div>
        {authorizedStaff ? (
          <Button type="button" variant="outline" onClick={clearProfile} className="gap-2">
            <LockKeyhole size={16} aria-hidden="true" />
            Lock Profile
          </Button>
        ) : null}
      </header>

      <section className="overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white">
        <div className="border-b border-[#E5E5E5] bg-[#FAFAFA] p-5">
          <form onSubmit={handleSearch} className="mx-auto max-w-3xl">
            <Label htmlFor="staff-search" className="text-sm font-semibold text-[#1E1E1E]">
              Employee name or employee code
            </Label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#808080]"
                  aria-hidden="true"
                />
                <Input
                  id="staff-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setSearchSubmitted(false);
                    setAuthorizedStaff(null);
                  }}
                  placeholder="e.g. Zahra Kohan or EMP-1042"
                  autoComplete="off"
                  className="h-12 rounded-[10px] border-[#CFCFCF] pl-11 focus-visible:border-[#285DE1] focus-visible:ring-[#285DE1]/20"
                />
              </div>
              <Button
                type="submit"
                disabled={!normalizedSearch}
                className="h-12 bg-[#285DE1] px-6 text-white hover:bg-[#1F4FC5]"
              >
                Find Employee
              </Button>
            </div>
          </form>
        </div>

        {!searchSubmitted && !authorizedStaff ? (
          <div className="flex min-h-[430px] flex-col items-center justify-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E9F4FC] text-[#285DE1]">
              <LockKeyhole size={30} aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-xl font-semibold text-[#1E1E1E]">Personnel records are protected</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#4D4D4D]">
              No staff list or private profile data is displayed until a specific employee is found and a manager PIN is verified.
            </p>
            <DemoHint label="Employee code" value="EMP-1042" className="mt-4" />
          </div>
        ) : null}

        {searchSubmitted && !authorizedStaff ? (
          <div className="mx-auto min-h-[430px] max-w-3xl p-5 sm:p-8">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">
              {searchResults.length === 1 ? '1 matching employee' : `${searchResults.length} matching employees`}
            </div>
            {searchResults.length > 0 ? (
              <div className="space-y-3">
                {searchResults.map((staff) => (
                  <div
                    key={staff.id}
                    className="flex flex-col gap-4 rounded-[14px] border border-[#E5E5E5] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E9F4FC] font-semibold text-[#285DE1]">
                      {staff.name.split(' ').map((part) => part[0]).join('')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[#1E1E1E]">{staff.name}</div>
                      <div className="mt-1 font-mono text-xs text-[#4D4D4D]">{staff.employeeCode}</div>
                    </div>
                    <Button
                      type="button"
                      onClick={() => requestAccess(staff)}
                      className="gap-2 bg-[#285DE1] text-white hover:bg-[#1F4FC5]"
                    >
                      <KeyRound size={16} aria-hidden="true" />
                      Authorize & Open
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[14px] border border-dashed border-[#CFCFCF] bg-[#FAFAFA] p-10 text-center">
                <UserRound size={32} className="mx-auto text-[#808080]" aria-hidden="true" />
                <h2 className="mt-4 font-semibold text-[#1E1E1E]">No employee found</h2>
                <p className="mt-1 text-sm text-[#4D4D4D]">Check the employee name or enter the complete employee code.</p>
              </div>
            )}
          </div>
        ) : null}

        {authorizedStaff ? <AuthorizedProfile staff={authorizedStaff} /> : null}
      </section>

      <Dialog open={Boolean(authorizationTarget)} onOpenChange={(open) => !open && closeAuthorization()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#E9F4FC] text-[#285DE1]">
              <ShieldCheck size={22} aria-hidden="true" />
            </div>
            <DialogTitle>Manager Authorization Required</DialogTitle>
            <DialogDescription>
              Verify store manager access before opening the full profile for {authorizationTarget?.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={authorizeProfile} className="space-y-4">
            <div>
              <Label htmlFor="manager-pin">Manager PIN</Label>
              <Input
                id="manager-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={managerPin}
                onChange={(event) => {
                  setManagerPin(event.target.value.replace(/\D/g, '').slice(0, 4));
                  setAuthorizationError(null);
                }}
                placeholder="Enter 4-digit PIN"
                autoFocus
                className="mt-2 h-11 font-mono tracking-[0.35em]"
              />
              <DemoHint label="Manager PIN" value={DEMO_MANAGER_PIN} className="mt-2" />
              {authorizationError ? (
                <p className="mt-2 text-sm text-[#B91C1C]" role="alert">{authorizationError}</p>
              ) : null}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={closeAuthorization}>Cancel</Button>
              <Button
                type="submit"
                disabled={managerPin.length !== 4}
                className="bg-[#285DE1] text-white hover:bg-[#1F4FC5]"
              >
                Verify & Open Profile
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AuthorizedProfile({ staff }: { staff: StaffMember }) {
  const status = statusStyles[staff.status];
  const targetProgress = Math.min((staff.salesThisMonth / staff.target) * 100, 100);

  return (
    <div className="p-5 sm:p-7">
      <div className="flex flex-col gap-5 border-b border-[#E5E5E5] pb-6 lg:flex-row lg:items-center">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#285DE1] text-xl font-semibold text-white">
          {staff.name.split(' ').map((part) => part[0]).join('')}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-semibold text-[#1E1E1E]">{staff.name}</h2>
            <Badge className={`border-0 ${status.className}`}>{status.label}</Badge>
          </div>
          <div className="mt-1 text-sm text-[#4D4D4D]">
            {staff.role} · <span className="font-mono">{staff.employeeCode}</span>
          </div>
        </div>
        <div className="rounded-[10px] bg-[#E5FFFE] px-4 py-3 text-sm text-[#047857]">
          <div className="flex items-center gap-2 font-semibold">
            <BadgeCheck size={17} aria-hidden="true" />
            Manager verified
          </div>
          <div className="mt-1 text-xs">{DEMO_MANAGER_NAME}</div>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <ProfileSection title="Performance">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Sales this month" value={formatCurrency(staff.salesThisMonth)} />
            <Metric label="Transactions" value={String(staff.transactionsHandled)} icon={ShoppingCart} />
            <Metric label="Customer rating" value={staff.customerRating.toFixed(1)} icon={Star} />
            <Metric label="Commission" value={formatCurrency(staff.commissionEarned)} />
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#4D4D4D]">Monthly target</span>
              <span className="font-semibold text-[#285DE1]">{staff.performance.toFixed(1)}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E5E5E5]">
              <div className="h-full rounded-full bg-[#285DE1]" style={{ width: `${targetProgress}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-[#4D4D4D]">
              <span>{formatCurrency(staff.salesThisMonth)}</span>
              <span>Target {formatCurrency(staff.target)}</span>
            </div>
          </div>
        </ProfileSection>

        <ProfileSection title="Contact & Shift">
          <div className="grid gap-3 sm:grid-cols-2">
            <Detail icon={Mail} label="Email" value={staff.email} />
            <Detail icon={Phone} label="Phone" value={staff.phone} />
            <Detail icon={Clock3} label="Scheduled shift" value={`${staff.shiftStart} – ${staff.shiftEnd}`} />
            <Detail icon={CheckCircle2} label="Clock-in" value={staff.clockInTime} />
          </div>
        </ProfileSection>

        <div className="grid gap-4 lg:grid-cols-2">
          <ProfileSection title="Attendance">
            <div className="grid grid-cols-3 gap-2">
              <Metric label="Attendance" value={`${staff.attendanceRate}%`} icon={CalendarDays} />
              <Metric label="Punctuality" value={`${staff.punctuality}%`} icon={Clock3} />
              <Metric label="Days off" value={String(staff.daysOffRemaining)} icon={CalendarDays} />
            </div>
          </ProfileSection>

          <ProfileSection title="Access & Permissions">
            <div className="flex items-center justify-between rounded-[10px] bg-[#F5F5F5] p-3">
              <span className="text-sm text-[#4D4D4D]">Access level</span>
              <Badge className="border-0 bg-[#285DE1] text-white">{staff.accessLevel}</Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {staff.permissions.map((permission) => (
                <Badge key={permission} variant="outline" className="border-[#C7D9EC] bg-[#E9F4FC] text-[#285DE1]">
                  {permission}
                </Badge>
              ))}
            </div>
          </ProfileSection>
        </div>
      </div>
    </div>
  );
}

function ProfileSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[14px] border border-[#E5E5E5] p-4">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#4D4D4D]">{title}</h3>
      {children}
    </section>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-[10px] bg-[#F5F5F5] p-3">
      <Icon size={17} className="mt-0.5 shrink-0 text-[#285DE1]" aria-hidden="true" />
      <div className="min-w-0">
        <div className="text-xs text-[#4D4D4D]">{label}</div>
        <div className="mt-1 break-words text-sm font-semibold text-[#1E1E1E]">{value}</div>
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: typeof Star;
}) {
  return (
    <div className="min-w-0 rounded-[10px] bg-[#F5F5F5] p-3">
      {Icon ? <Icon size={16} className="mb-2 text-[#285DE1]" aria-hidden="true" /> : null}
      <div className="truncate text-lg font-semibold text-[#1E1E1E]">{value}</div>
      <div className="mt-1 text-[11px] font-medium uppercase tracking-wide text-[#4D4D4D]">{label}</div>
    </div>
  );
}
