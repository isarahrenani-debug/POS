import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Button } from './ui/button';
import { useWorkingBranch } from '../context/WorkingBranchContext';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  collapsed: boolean;
  onToggle: () => void;
}

const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: '/assets/dgland-shell/71b57.svg', shortcut: 'F1' },
  { id: 'pos', label: 'POS / New Sale', icon: '/assets/dgland-shell/30c43.svg', shortcut: 'F2' },
  { id: 'products', label: 'Products', icon: '/assets/dgland-shell/a374d.svg' },
  { id: 'inventory', label: 'Inventory', icon: '/assets/dgland-shell/8ff61.svg', shortcut: 'F3' },
  { id: 'storage', label: 'Storage Locations', icon: '/assets/dgland-shell/8ddcf.svg' },
  { id: 'purchase', label: 'Purchase', icon: '/assets/dgland-shell/102d4.svg' },
  { id: 'repairs', label: 'Repairs & Warranties', icon: '/assets/dgland-shell/23fa2.svg', shortcut: 'F4' },
  { id: 'customers', label: 'Customers', icon: '/assets/dgland-shell/6c778.svg' },
  { id: 'reports', label: 'Reports & Analytics', icon: '/assets/dgland-shell/63fe6.svg' },
  { id: 'staff', label: 'HR', icon: '/assets/dgland-shell/6c778.svg' },
  { id: 'settings', label: 'Settings', icon: '/assets/dgland-shell/b75ad.svg' },
];

export function Sidebar({ currentPage, onNavigate, collapsed, onToggle }: SidebarProps) {
  const { activeBranch } = useWorkingBranch();

  return (
    <aside
      className={`fixed bottom-5 left-5 top-5 z-40 hidden flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_10px_18px_rgba(0,0,0,0.12)] transition-[width] duration-200 md:flex ${
        collapsed ? 'w-[88px]' : 'w-64'
      }`}
    >
      <div className="relative flex h-[86px] shrink-0 items-center justify-center border-b border-[#E5E5E5]">
        <div
          className={collapsed ? 'h-[34px] w-[34px] overflow-hidden' : 'h-[34px] w-[118px] overflow-hidden'}
          aria-label="DGLAND"
        >
          <img
            src="/assets/dgland-shell/d2a84.png"
            alt="DGLAND"
            className={collapsed
              ? 'h-[34px] w-[166px] max-w-none object-contain object-left'
              : 'relative -left-[38px] h-[34px] w-[156px] max-w-none object-contain'}
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          className={`absolute h-8 w-8 rounded-[9px] text-[#4D4D4D] hover:bg-[#F5F5F5] ${
            collapsed ? 'bottom-1 right-1' : 'right-3 top-1/2 -translate-y-1/2'
          }`}
        >
          {collapsed ? <PanelLeftOpen size={17} aria-hidden="true" /> : <PanelLeftClose size={17} aria-hidden="true" />}
        </Button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-2 scrollbar-hide" aria-label="Primary navigation">
        <div className="space-y-1.5">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <Button
                key={item.id}
                type="button"
                variant="ghost"
                onClick={() => onNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                className={`h-10 w-full gap-3 rounded-[12px] text-sm font-medium ${
                  collapsed ? 'justify-center px-0' : 'justify-start px-4'
                } ${
                  isActive
                    ? 'bg-[#285DE1] text-white hover:bg-[#285DE1] hover:text-white'
                    : 'text-[#2E2E2E] hover:bg-[#F5F5F5] hover:text-[#1E1E1E]'
                }`}
              >
                <img
                  src={item.icon}
                  alt=""
                  className={`h-5 w-5 brightness-0 ${isActive ? 'invert' : ''}`}
                  aria-hidden="true"
                />
                {!collapsed ? <span>{item.label}</span> : null}
                {!collapsed && 'shortcut' in item ? (
                  <span className={`ml-auto text-[10px] ${isActive ? 'text-white/80' : 'text-[#808080]'}`}>
                    {item.shortcut}
                  </span>
                ) : null}
              </Button>
            );
          })}
        </div>
      </nav>

      <div className={`shrink-0 border-t border-[#E5E5E5] text-center ${collapsed ? 'px-2 py-5' : 'px-4 py-6'}`}>
        <div className="flex flex-col items-center gap-1">
          <img
            src="/assets/dgland-shell/1f91f.svg"
            alt=""
            className="mb-2 h-4 w-4"
            aria-hidden="true"
          />
          {!collapsed ? (
            <>
              <div className="text-xs font-medium text-[#1E1E1E]">Current Store</div>
              <div className="text-sm font-semibold text-[#1E1E1E]">
                {activeBranch?.name ?? 'Main Branch - Tehran'}
              </div>
              <div className="text-xs text-[#808080]">Open: 9:00 AM - 9:00 PM</div>
            </>
          ) : (
            <div className="text-[10px] font-semibold text-[#4D4D4D]" title={activeBranch?.name}>
              Store
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
