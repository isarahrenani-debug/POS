import { IconMenu2 } from '@tabler/icons-react';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from './ui/sheet';
import { Button } from './ui/button';
import { useState } from 'react';
import { useWorkingBranch } from '../context/WorkingBranchContext';

interface MobileSidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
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

export function MobileSidebar({ currentPage, onNavigate }: MobileSidebarProps) {
  const [open, setOpen] = useState(false);
  const { activeBranch } = useWorkingBranch();

  const handleNavigate = (page: string) => {
    onNavigate(page);
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <IconMenu2 size={24} stroke={1.5} />
          <span className="sr-only">Toggle menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 border-0 bg-white p-0">
        <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
        <div className="flex h-full flex-col">
          <div className="flex h-[86px] shrink-0 items-center justify-center border-b border-[#E5E5E5]">
            <div className="h-[34px] w-[118px] overflow-hidden">
              <img
                src="/assets/dgland-shell/d2a84.png"
                alt="DGLAND"
                className="relative -left-[38px] h-[34px] w-[156px] max-w-none object-contain"
              />
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-2 scrollbar-hide">
            <div className="space-y-1.5">
              {menuItems.map((item) => {
                const isActive = currentPage === item.id;
                return (
                  <Button
                    key={item.id}
                    type="button"
                    variant="ghost"
                    onClick={() => handleNavigate(item.id)}
                    className={`h-10 w-full justify-start gap-3 rounded-[12px] px-4 text-sm font-medium ${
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
                    <span>{item.label}</span>
                    {'shortcut' in item ? (
                      <span className={`ml-auto text-[10px] ${isActive ? 'text-white/80' : 'text-[#808080]'}`}>
                        {item.shortcut}
                      </span>
                    ) : null}
                  </Button>
                );
              })}
            </div>
          </nav>

          <div className="shrink-0 border-t border-[#E5E5E5] px-4 py-6 text-center">
            <div className="flex flex-col items-center gap-1">
              <img src="/assets/dgland-shell/1f91f.svg" alt="" className="mb-2 h-4 w-4" aria-hidden="true" />
              <div className="text-xs font-medium text-[#1E1E1E]">Current Store</div>
              <div className="text-sm font-semibold text-[#1E1E1E]">
                {activeBranch?.name ?? 'Main Branch - Tehran'}
              </div>
              <div className="text-xs text-[#808080]">Open: 9:00 AM - 9:00 PM</div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
