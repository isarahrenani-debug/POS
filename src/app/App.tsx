import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { POSPage } from './components/POSPage';
import { InventoryPage } from './components/InventoryPage';
import { CustomersPage } from './components/CustomersPage';
import { RepairsPage } from './components/RepairsPage';
import { PurchaseOrdersPage } from './components/PurchaseOrdersPage';
import { ReportsPage } from './components/ReportsPage';
import { StaffPage } from './components/StaffPage';
import { SettingsPage } from './components/SettingsPage';
import { StoragePage } from './components/StoragePage';
import { ProductsPage } from './components/ProductsPage';
import { LoginPage, type AuthMode } from './components/LoginPage';
import { ProductCatalogProvider } from './context/ProductCatalogContext';
import { useWorkingBranch, WorkingBranchProvider } from './context/WorkingBranchContext';
import { InventoryOperationsProvider } from './context/InventoryOperationsContext';
import { supabase } from '../lib/supabaseClient';

const AUTH_MODE_KEY = 'dgland-auth-mode';

function AppContent() {
  const {
    activeBranch,
    branchSwitchBlocked,
    branchSwitchBlockReason,
    startShift,
    clearWorkingBranch,
  } = useWorkingBranch();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [recordTarget, setRecordTarget] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode | null>(() => {
    if (typeof window === 'undefined') return null;
    return window.sessionStorage.getItem(AUTH_MODE_KEY) === 'demo' ? 'demo' : null;
  });
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    let mounted = true;
    const restoreSession = async () => {
      if (authMode === 'demo') {
        setAuthChecked(true);
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      if (data.session) {
        setAuthMode('supabase');
      } else {
        window.sessionStorage.removeItem(AUTH_MODE_KEY);
        clearWorkingBranch();
      }
      setAuthChecked(true);
    };
    void restoreSession();
    return () => {
      mounted = false;
    };
  }, [authMode, clearWorkingBranch]);

  const handleAuthenticated = (mode: AuthMode) => {
    setAuthMode(mode);
    window.sessionStorage.setItem(AUTH_MODE_KEY, mode);
  };

  const handleLogout = async () => {
    if (branchSwitchBlocked) {
      window.alert(
        branchSwitchBlockReason
          ?? 'Complete or clear the unfinished sale before logging out.',
      );
      return;
    }
    if (authMode === 'supabase') {
      const { error } = await supabase.auth.signOut();
      if (error) {
        window.alert(`Logout failed: ${error.message}`);
        return;
      }
    }
    window.sessionStorage.removeItem(AUTH_MODE_KEY);
    clearWorkingBranch();
    setAuthMode(null);
    setCurrentPage('dashboard');
    setRecordTarget(null);
  };

  const handleNavigate = (target: string) => {
    const [page, recordId] = target.split(':');
    setCurrentPage(page);
    setRecordTarget(recordId ?? null);
  };

  useEffect(() => {
    const shortcutRoutes: Record<string, string> = {
      F1: 'dashboard',
      F2: 'pos',
      F3: 'inventory',
      F4: 'repairs',
    };
    const handleGlobalShortcut = (event: KeyboardEvent) => {
      const destination = shortcutRoutes[event.key];
      if (!destination) return;
      event.preventDefault();
      handleNavigate(destination);
    };
    window.addEventListener('keydown', handleGlobalShortcut, true);
    return () => window.removeEventListener('keydown', handleGlobalShortcut, true);
  }, []);

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={handleNavigate} />;
      case 'pos':
        return <POSPage />;
      case 'products':
        return <ProductsPage />;
      case 'inventory':
        return <InventoryPage initialSku={recordTarget} onNavigate={handleNavigate} />;
      case 'storage':
        return <StoragePage />;
      case 'purchase':
        return <PurchaseOrdersPage />;
      case 'repairs':
        return <RepairsPage initialRepairId={recordTarget} onNavigate={handleNavigate} />;
      case 'customers':
        return <CustomersPage />;
      case 'reports':
        return <ReportsPage />;
      case 'staff':
        return <StaffPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <Dashboard onNavigate={handleNavigate} />;
    }
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted text-sm text-muted-foreground">
        Restoring session…
      </div>
    );
  }

  if (!authMode || !activeBranch) {
    return (
      <LoginPage
        authMode={authMode}
        onAuthenticated={handleAuthenticated}
        onStartShift={startShift}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#BEBEBE] py-px">
      <Sidebar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((current) => !current)}
      />
      <Header
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        sidebarCollapsed={sidebarCollapsed}
      />
      <main className={`m-4 min-h-[calc(100vh-7.75rem)] rounded-[24px] bg-white p-4 shadow-[0_10px_18px_rgba(0,0,0,0.12)] transition-[margin] duration-200 sm:p-6 md:mb-5 md:mr-5 md:mt-6 md:min-h-[calc(100vh-8.75rem)] md:p-8 ${
        sidebarCollapsed ? 'md:ml-[132px]' : 'md:ml-[300px]'
      }`}>
        {renderPage()}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ProductCatalogProvider>
      <WorkingBranchProvider>
        <InventoryOperationsProvider>
          <AppContent />
        </InventoryOperationsProvider>
      </WorkingBranchProvider>
    </ProductCatalogProvider>
  );
}
