import { useState } from 'react';
import { Plus, Building2, MapPin, Check, AlertCircle, Info, Trash2, Pencil, Save, X } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { Badge } from "./ui/badge";
import { inventoryRecords } from '../data/mockData';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";

interface StorageLocation {
  id: string;
  name: string;
  address: string;
  type: 'Store' | 'Warehouse' | 'Transit';
  capacity: number;
  status: 'Active' | 'Inactive';
  isDefault: boolean;
}

const INITIAL_DATA: StorageLocation[] = [
  {
    id: '1',
    name: 'Tehran — Chaarsoo',
    address: 'Tehran, Jomhouri St., Chaarsoo Mall',
    type: 'Store',
    capacity: 1000,
    status: 'Active',
    isDefault: true,
  },
  {
    id: '2',
    name: 'Central Warehouse — Tehran',
    address: 'Tehran, Fath Hwy., Shadabad Industrial Zone',
    type: 'Warehouse',
    capacity: 5000,
    status: 'Active',
    isDefault: false,
  },
  {
    id: '3',
    name: 'Tehran — Palladium',
    address: 'Tehran, Moghadas Ardabili St., Palladium Mall',
    type: 'Store',
    capacity: 2000,
    status: 'Inactive',
    isDefault: false,
  },
  {
    id: '4',
    name: 'Tehran — Kourosh',
    address: 'Tehran, Sattari Hwy., Kourosh Mall',
    type: 'Store',
    capacity: 200,
    status: 'Active',
    isDefault: false,
  }
];

export function StoragePage() {
  const [locations, setLocations] = useState<StorageLocation[]>(INITIAL_DATA);
  const [editingId, setEditingId] = useState<string | null>(null);
  const activeCapacity = locations
    .filter((location) => location.status === 'Active')
    .reduce((total, location) => total + location.capacity, 0);
  const unitsStored = inventoryRecords.reduce((total, record) => total + record.onHand, 0);
  const capacityUtilization = activeCapacity > 0
    ? Math.min(100, Math.round((unitsStored / activeCapacity) * 100))
    : 0;

  const handleUpdate = (id: string, field: keyof StorageLocation, value: any) => {
    setLocations(locations.map(loc => {
      if (loc.id === id) {
        // Validation logic: Cannot set Default location to Inactive
        if (loc.isDefault && field === 'status' && value === 'Inactive') {
          return loc; // Ignore change or show toast (omitted for simplicity)
        }
        return { ...loc, [field]: value };
      }
      return loc;
    }));
  };

  const handleSetDefault = (id: string) => {
    setLocations(locations.map(loc => ({
      ...loc,
      isDefault: loc.id === id,
      // If setting as default, ensure it's Active
      status: loc.id === id ? 'Active' : loc.status
    })));
  };

  const addNewRow = () => {
    const newId = Math.random().toString(36).substr(2, 9);
    setLocations([
      ...locations,
      {
        id: newId,
        name: '',
        address: '',
        type: 'Warehouse',
        capacity: 0,
        status: 'Active',
        isDefault: false,
      }
    ]);
    setEditingId(newId);
  };

  const handleDelete = (id: string) => {
    setLocations(locations.filter(loc => loc.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Storage Locations</h1>
          <p className="text-gray-600 mt-1">
            Manage your physical storage locations.
          </p>
        </div>
        <button 
          onClick={addNewRow}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Location
        </button>
      </div>

      {/* Workspace Area */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Contextual Help for "Default" logic based on behavioral report */}
        <div className="bg-blue-50 p-4 border-b border-blue-100 flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
          <div className="text-sm text-blue-800">
            <span className="font-semibold">Quick Tip:</span> The <strong>Default</strong> location is where new inventory arrives automatically. 
            Setting a location as default will automatically make it <strong>Active</strong>.
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead className="w-[50px]"></TableHead>
                <TableHead className="min-w-[200px]">Location Name</TableHead>
                <TableHead className="min-w-[250px]">Address</TableHead>
                <TableHead className="w-[150px]">Type</TableHead>
                <TableHead className="w-[120px]">Capacity</TableHead>
                <TableHead className="w-[150px]">Status</TableHead>
                <TableHead className="w-[180px] text-right">Default Storage</TableHead>
                <TableHead className="w-[100px] text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {locations.map((loc) => {
                const isEditing = editingId === loc.id;
                
                return (
                  <TableRow key={loc.id} className="group">
                    <TableCell>
                      <Building2 className={`w-5 h-5 ${loc.status === 'Active' ? 'text-gray-500' : 'text-gray-300'}`} />
                    </TableCell>
                    
                    {/* Name */}
                    <TableCell>
                      {isEditing ? (
                        <input
                          type="text"
                          value={loc.name}
                          onChange={(e) => handleUpdate(loc.id, 'name', e.target.value)}
                          placeholder="Enter name..."
                          className="w-full bg-white border border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary rounded px-2 py-1 outline-none transition-all placeholder:text-gray-400 font-medium text-sm"
                          autoFocus
                        />
                      ) : (
                        <span className="font-medium text-gray-900">{loc.name || '—'}</span>
                      )}
                    </TableCell>

                    {/* Address */}
                    <TableCell>
                      {isEditing ? (
                        <div className="relative">
                          <MapPin className="w-3 h-3 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={loc.address}
                            onChange={(e) => handleUpdate(loc.id, 'address', e.target.value)}
                            placeholder="Enter address..."
                            className="w-full bg-white border border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary rounded pl-7 pr-2 py-1 outline-none transition-all text-sm text-gray-600"
                          />
                        </div>
                      ) : (
                        <span className="text-gray-600 text-sm truncate block max-w-[250px]">{loc.address || '—'}</span>
                      )}
                    </TableCell>

                    {/* Type */}
                    <TableCell>
                      {isEditing ? (
                        <select
                          value={loc.type}
                          onChange={(e) => handleUpdate(loc.id, 'type', e.target.value)}
                          className="w-full bg-white border border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary rounded px-2 py-1 outline-none transition-all text-sm cursor-pointer"
                        >
                          <option value="Store">Retail Store</option>
                          <option value="Warehouse">Warehouse</option>
                          <option value="Transit">In Transit</option>
                        </select>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-md bg-gray-100 text-gray-700 text-xs font-medium border border-gray-200">
                          {loc.type}
                        </span>
                      )}
                    </TableCell>

                    {/* Capacity */}
                    <TableCell>
                      {isEditing ? (
                        <input
                          type="number"
                          value={loc.capacity || ''}
                          onChange={(e) => handleUpdate(loc.id, 'capacity', parseInt(e.target.value) || 0)}
                          className="w-full bg-white border border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary rounded px-2 py-1 outline-none transition-all text-sm font-mono text-right"
                        />
                      ) : (
                        <div className="font-mono text-sm text-gray-600">{loc.capacity.toLocaleString()}</div>
                      )}
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      {isEditing ? (
                        <div className="relative">
                          <select
                            value={loc.status}
                            onChange={(e) => handleUpdate(loc.id, 'status', e.target.value)}
                            disabled={loc.isDefault}
                            className={`w-full appearance-none pl-3 pr-8 py-1 rounded-md text-sm font-medium border transition-colors cursor-pointer
                              ${loc.status === 'Active' 
                                ? 'bg-[#00A69E]/10 text-[#00A69E] border-[#00A69E]/20' 
                                : 'bg-gray-100 text-gray-500 border-gray-200'
                              }
                              ${loc.isDefault ? 'opacity-70 cursor-not-allowed' : ''}
                            `}
                          >
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                          </select>
                        </div>
                      ) : (
                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium border ${
                          loc.status === 'Active' 
                            ? 'bg-[#00A69E]/10 text-[#00A69E] border-[#00A69E]/20' 
                            : 'bg-gray-50 text-gray-600 border-gray-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${loc.status === 'Active' ? 'bg-[#00A69E]' : 'bg-gray-400'}`}></span>
                          {loc.status}
                        </span>
                      )}
                    </TableCell>

                    {/* Default Action */}
                    <TableCell className="text-right">
                      {loc.isDefault ? (
                        <div className="flex items-center justify-end gap-2">
                          <Badge variant="default" className="bg-primary hover:bg-primary/90 pointer-events-none">
                            <Check className="w-3 h-3 mr-1" /> Default
                          </Badge>
                        </div>
                      ) : (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                onClick={() => handleSetDefault(loc.id)}
                                disabled={isEditing} // Disable setting default while editing
                                className={`text-sm hover:underline decoration-dashed underline-offset-4 transition-colors font-medium px-2 py-1 rounded ${
                                  isEditing ? 'text-gray-300 cursor-not-allowed' : 'text-gray-400 hover:text-primary'
                                }`}
                              >
                                Set as Default
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Make {loc.name || 'this location'} the default for new inventory.</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </TableCell>

                    {/* Actions: Edit & Delete */}
                    <TableCell>
                      <div className="flex items-center justify-center gap-2">
                        {isEditing ? (
                          <button
                            onClick={() => setEditingId(null)}
                            className="p-1.5 bg-[#00A69E]/10 text-[#00A69E] hover:bg-[#00A69E]/20 rounded-lg transition-colors border border-[#00A69E]/20"
                            title="Save"
                          >
                            <Save className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => setEditingId(loc.id)}
                            className="p-1.5 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}

                        {!loc.isDefault && (
                          <button
                            onClick={() => handleDelete(loc.id)}
                            className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Remove Location"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-2">Capacity Utilization</h3>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500"
              style={{ width: `${capacityUtilization}%` }}
            />
          </div>
          <p className="text-sm text-gray-600 mt-2">
            {capacityUtilization}% used · {unitsStored.toLocaleString()} of{' '}
            {activeCapacity.toLocaleString()} active-location units.
          </p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-2">Active Locations</h3>
          <p className="text-3xl font-bold text-gray-900">{locations.filter(l => l.status === 'Active').length}</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-2">Total Capacity</h3>
          <p className="text-3xl font-bold text-gray-900">
            {locations.reduce((sum, l) => sum + l.capacity, 0).toLocaleString()} <span className="text-sm font-normal text-gray-500">units</span>
          </p>
        </div>
      </div>
    </div>
  );
}
