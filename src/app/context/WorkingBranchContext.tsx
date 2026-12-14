import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  retailBranches,
  type InventoryLocation,
} from '../data/mockData';

const SESSION_KEY = 'dgland-active-working-branch';

interface WorkingBranchContextValue {
  activeBranch: InventoryLocation | null;
  branchSwitchBlocked: boolean;
  branchSwitchBlockReason: string | null;
  startShift: (branchId: string, code: string) => string | null;
  clearWorkingBranch: () => void;
  setBranchSwitchBlocked: (blocked: boolean, reason?: string) => void;
}

const WorkingBranchContext = createContext<WorkingBranchContextValue | null>(null);

const getStoredBranchId = () => {
  if (typeof window === 'undefined') return null;
  const storedBranchId = window.sessionStorage.getItem(SESSION_KEY);
  return retailBranches.some((branch) => branch.id === storedBranchId)
    ? storedBranchId
    : null;
};

export function WorkingBranchProvider({ children }: { children: ReactNode }) {
  const [activeBranchId, setActiveBranchId] = useState<string | null>(getStoredBranchId);
  const [branchSwitchBlocked, setBranchSwitchBlockedState] = useState(false);
  const [branchSwitchBlockReason, setBranchSwitchBlockReason] = useState<string | null>(null);

  const activeBranch = retailBranches.find((branch) => branch.id === activeBranchId) ?? null;

  const startShift = useCallback((branchId: string, code: string) => {
    const branch = retailBranches.find((candidate) => candidate.id === branchId);
    if (!branch) return 'Select an active retail branch.';
    if (!branch.code) return 'No demo branch code is configured for this location.';
    if (branch.code !== code.trim()) return 'Branch code does not match the selected location.';
    if (activeBranchId && activeBranchId !== branchId) {
      return 'Log out before starting a shift at another branch.';
    }

    setActiveBranchId(branch.id);
    window.sessionStorage.setItem(SESSION_KEY, branch.id);
    return null;
  }, [activeBranchId]);

  const clearWorkingBranch = useCallback(() => {
    setActiveBranchId(null);
    window.sessionStorage.removeItem(SESSION_KEY);
    setBranchSwitchBlockedState(false);
    setBranchSwitchBlockReason(null);
  }, []);

  const setBranchSwitchBlocked = useCallback((blocked: boolean, reason?: string) => {
    setBranchSwitchBlockedState(blocked);
    setBranchSwitchBlockReason(blocked ? reason ?? 'Complete the current workflow first.' : null);
  }, []);

  const value = useMemo(
    () => ({
      activeBranch,
      branchSwitchBlocked,
      branchSwitchBlockReason,
      startShift,
      clearWorkingBranch,
      setBranchSwitchBlocked,
    }),
    [
      activeBranch,
      branchSwitchBlocked,
      branchSwitchBlockReason,
      startShift,
      clearWorkingBranch,
      setBranchSwitchBlocked,
    ],
  );

  return (
    <WorkingBranchContext.Provider value={value}>
      {children}
    </WorkingBranchContext.Provider>
  );
}

export function useWorkingBranch() {
  const context = useContext(WorkingBranchContext);
  if (!context) {
    throw new Error('useWorkingBranch must be used within WorkingBranchProvider.');
  }
  return context;
}
