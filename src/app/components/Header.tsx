import { 
  IconSearch, 
  IconBell, 
  IconMoon, 
  IconCalendar, 
  IconWorld, 
  IconUser, 
  IconLogout,
  IconBuildingStore,
  IconChevronDown,
} from '@tabler/icons-react';
import { useState } from 'react';
import { MobileSidebar } from './MobileSidebar';
import { useWorkingBranch } from '../context/WorkingBranchContext';
import { useInventoryOperations } from '../context/InventoryOperationsContext';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface HeaderProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onLogout: () => void;
  sidebarCollapsed: boolean;
}

export function Header({ currentPage, onNavigate, onLogout, sidebarCollapsed }: HeaderProps) {
  const { activeBranch } = useWorkingBranch();
  const { getInventoryRecord } = useInventoryOperations();
  const notifications = [
    {
      id: 1,
      message: `Low stock: PlayStation 5 (${
        activeBranch
          ? getInventoryRecord('PS5-DISC-WHT', activeBranch.id).available
          : '—'
      } sellable)`,
      type: 'warning',
    },
    { id: 2, message: 'Repair R002 ready for pickup', type: 'info' },
  ];
  const [language, setLanguage] = useState('EN');
  const [currentDateTime] = useState(new Date('2021-12-24T12:04:00'));

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric',
    });
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true
    });
  }

  return (
    <header className={`mx-4 mt-4 rounded-[20px] bg-white px-4 py-3 shadow-[0_10px_15px_-3px_rgba(0,0,0,0.10)] transition-[margin] duration-200 md:mr-5 md:mt-5 md:px-6 ${
      sidebarCollapsed ? 'md:ml-[132px]' : 'md:ml-[300px]'
    }`}>
      <div className="flex min-h-12 items-center justify-between gap-3">
        
        {/* Left: Mobile Menu & Welcome Message */}
        <div className="flex items-center gap-4">
          <div className="md:hidden">
            <MobileSidebar currentPage={currentPage} onNavigate={onNavigate} />
          </div>
          
          <div className="hidden flex-col md:flex">
            <div className="font-['Inter:Bold'] text-2xl font-bold leading-6 text-[#2E2E2E]">
              Welcome Ali!
            </div>
            <p className="mt-1 text-xs font-medium text-[#808080]">
              {formatDate(currentDateTime)} &nbsp;•&nbsp; {formatTime(currentDateTime)}
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          <div
            className="hidden h-10 max-w-64 items-center gap-2 rounded-[8px] px-3 text-[#1E1E1E] lg:flex"
            aria-label="Active working branch"
          >
            <IconBuildingStore size={18} stroke={1.75} />
            <span className="max-w-36 truncate text-xs font-medium">
              {activeBranch?.name}
            </span>
            <IconChevronDown size={16} stroke={1.75} />
          </div>

          <Button variant="ghost" size="icon" aria-label="Search" className="text-[#1E1E1E]">
            <IconSearch size={20} stroke={1.5} />
          </Button>

          {/* Language Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="hidden h-10 gap-2 px-2 text-[#1E1E1E] sm:flex">
                <IconWorld size={20} stroke={1.5} />
                <span className="font-['Lato:Medium'] text-sm font-medium">{language}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-white border border-[#E5E5E5] rounded-[14px]">
              <DropdownMenuItem onClick={() => setLanguage('EN')}>
                English
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLanguage('FA')}>
                فارسی (Farsi)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="ghost" size="icon" aria-label="Toggle theme" className="hidden text-[#1E1E1E] sm:inline-flex">
            <IconMoon size={20} stroke={1.5} />
          </Button>

          <Button variant="ghost" size="icon" aria-label="Open calendar" className="hidden text-[#1E1E1E] sm:inline-flex">
            <IconCalendar size={20} stroke={1.5} />
          </Button>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Notifications" className="relative text-[#1E1E1E]">
                <IconBell size={20} stroke={1.5} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full border border-[#F5F5F5] bg-[#FC4646]" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 bg-white border border-[#E5E5E5] rounded-[14px]">
              <DropdownMenuLabel>Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {notifications.map((notif) => (
                <DropdownMenuItem key={notif.id}>
                  {notif.message}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Profile */}
          <div className="ml-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open account menu"
                  className="relative h-10 w-10 rounded-full border-2 border-white bg-[#7ABCEC] p-0 shadow-sm hover:bg-[#7ABCEC]"
                >
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#00A69E]" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-white border border-[#E5E5E5] rounded-[14px]">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onNavigate('settings')}>
                  <IconUser size={16} stroke={1.5} className="mr-2" />
                  Edit Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onLogout}
                  className="text-[#FB2D2D] focus:text-[#FB2D2D]"
                >
                  <IconLogout size={16} stroke={1.5} className="mr-2" />
                  Log Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

      </div>
    </header>
  );
}
