import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getInventoryRecord as getBaseInventoryRecord,
  type BranchInventory,
  type InventoryRecord,
} from '../data/mockData';

export type TransferStatus =
  | 'pending_approval'
  | 'approved'
  | 'in_transit'
  | 'received'
  | 'rejected'
  | 'cancelled';

export interface TransferRequest {
  id: string;
  sku: string;
  sourceLocationId: string;
  sourceLocationName: string;
  destinationBranchId: string;
  destinationBranchName: string;
  quantity: number;
  reason: string;
  status: TransferStatus;
  requestedAt: string;
}

interface NewTransferRequest {
  sku: string;
  sourceLocationId: string;
  sourceLocationName: string;
  destinationBranchId: string;
  destinationBranchName: string;
  quantity: number;
  reason: string;
}

interface InventoryOperationsContextValue {
  transferRequests: TransferRequest[];
  createTransferRequest: (request: NewTransferRequest) => TransferRequest;
  updateTransferStatus: (requestId: string, status: TransferStatus) => void;
  reserveStock: (sku: string, branchId: string, quantity: number) => string;
  adjustStock: (sku: string, branchId: string, countedQuantity: number) => void;
  getInventoryRecord: (sku: string, branchId: string) => InventoryRecord;
}

const SESSION_KEY = 'dgland-demo-transfer-requests';
const InventoryOperationsContext = createContext<InventoryOperationsContextValue | null>(null);

const getStoredRequests = (): TransferRequest[] => {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? '[]');
  } catch {
    return [];
  }
};

export function InventoryOperationsProvider({ children }: { children: ReactNode }) {
  const [transferRequests, setTransferRequests] = useState<TransferRequest[]>(getStoredRequests);
  const [reservationDeltas, setReservationDeltas] = useState<Record<string, number>>({});
  const [stockOverrides, setStockOverrides] = useState<Record<string, number>>({});

  useEffect(() => {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(transferRequests));
  }, [transferRequests]);

  const createTransferRequest = useCallback((request: NewTransferRequest) => {
    const nextRequest: TransferRequest = {
      ...request,
      id: `TR-${String(Date.now()).slice(-6)}`,
      status: 'pending_approval',
      requestedAt: 'Dec 24, 2021, 1:10 PM',
    };
    setTransferRequests((current) => [nextRequest, ...current]);
    return nextRequest;
  }, []);

  const updateTransferStatus = useCallback((requestId: string, status: TransferStatus) => {
    setTransferRequests((current) =>
      current.map((request) =>
        request.id === requestId ? { ...request, status } : request,
      ),
    );
  }, []);

  const reserveStock = useCallback((sku: string, branchId: string, quantity: number) => {
    const key = `${branchId}:${sku}`;
    setReservationDeltas((current) => ({
      ...current,
      [key]: (current[key] ?? 0) + quantity,
    }));
    return `RSV-${String(Date.now()).slice(-6)}`;
  }, []);

  const adjustStock = useCallback((sku: string, branchId: string, countedQuantity: number) => {
    setStockOverrides((current) => ({
      ...current,
      [`${branchId}:${sku}`]: Math.max(0, countedQuantity),
    }));
  }, []);

  const getInventoryRecord = useCallback((sku: string, branchId: string) => {
    const record = getBaseInventoryRecord(sku, branchId);
    const receivedRequests = transferRequests.filter(
      (request) => request.sku === sku && request.status === 'received',
    );
    const adjustBranch = (branch: BranchInventory): BranchInventory => {
      const delta = receivedRequests.reduce((total, request) => {
        if (request.destinationBranchId === branch.branchId) return total + request.quantity;
        if (request.sourceLocationId === branch.branchId) return total - request.quantity;
        return total;
      }, 0);
      return {
        ...branch,
        onHand: Math.max(0, branch.onHand + delta),
        available: Math.max(0, branch.available + delta),
      };
    };
    const currentBranch = adjustBranch({
      branchId,
      branch: '',
      onHand: record.onHand,
      reserved: record.reserved,
      onlinePool: record.onlinePool,
      available: record.available,
      lastSyncedAt: record.lastSyncedAt,
      syncStatus: record.syncStatus,
    });
    const warehouseDelta = receivedRequests.reduce(
      (total, request) =>
        request.sourceLocationId === record.warehouse.locationId
          ? total - request.quantity
          : total,
      0,
    );

    const reservationDelta = reservationDeltas[`${branchId}:${sku}`] ?? 0;
    const overriddenOnHand = stockOverrides[`${branchId}:${sku}`];
    const adjustedOnHand = overriddenOnHand ?? currentBranch.onHand;
    const nonSellable = record.displayDemo + record.damagedQuarantine;
    const sellablePhysical = Math.max(0, adjustedOnHand - nonSellable);
    const adjustedSalesFloor = Math.min(record.salesFloor, sellablePhysical);
    const adjustedBackroom = Math.max(0, sellablePhysical - adjustedSalesFloor);
    const adjustedReserved = currentBranch.reserved + reservationDelta;
    const adjustedAvailable = Math.max(
      0,
      adjustedSalesFloor + adjustedBackroom - adjustedReserved - currentBranch.onlinePool,
    );

    return {
      ...record,
      onHand: adjustedOnHand,
      reserved: adjustedReserved,
      available: adjustedAvailable,
      salesFloor: adjustedSalesFloor,
      sealedBackroom: adjustedBackroom,
      otherBranches: record.otherBranches.map(adjustBranch),
      warehouse: {
        ...record.warehouse,
        supply: Math.max(0, record.warehouse.supply + warehouseDelta),
      },
    };
  }, [reservationDeltas, stockOverrides, transferRequests]);

  const value = useMemo(
    () => ({
      transferRequests,
      createTransferRequest,
      updateTransferStatus,
      reserveStock,
      adjustStock,
      getInventoryRecord,
    }),
    [
      adjustStock,
      createTransferRequest,
      getInventoryRecord,
      reserveStock,
      transferRequests,
      updateTransferStatus,
    ],
  );

  return (
    <InventoryOperationsContext.Provider value={value}>
      {children}
    </InventoryOperationsContext.Provider>
  );
}

export function useInventoryOperations() {
  const context = useContext(InventoryOperationsContext);
  if (!context) {
    throw new Error(
      'useInventoryOperations must be used within InventoryOperationsProvider.',
    );
  }
  return context;
}
