import { useState } from 'react';
import { Search, Eye, Pencil, ChevronDown } from 'lucide-react';
import { customers } from '../data/mockData';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";

const getMembership = (totalPurchases: number) => {
  if (totalPurchases >= 5000) return 'Gold';
  if (totalPurchases >= 2500) return 'Silver';
  return 'Member';
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);

export function CustomersPage() {
  const [activeTab, setActiveTab] = useState('customers');

  return (
    <div className="space-y-6">
      {/* Top Navigation Tabs - Aligned with other pages style */}
      <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-gray-900">People</h1>
          <div className="bg-white p-1 rounded-lg border border-gray-200 inline-flex gap-1">
            {['Customers', 'Employees', 'Attendance Tracking'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab.toLowerCase().split(' ')[0])}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                  activeTab === tab.toLowerCase().split(' ')[0]
                    ? 'bg-gray-100 text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Customers List</h2>
          
          <div className="flex gap-3 w-full sm:w-auto">
            {/* Search Box */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Search..." 
                className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm w-full sm:w-64"
              />
            </div>
            
            {/* Membership Dropdown */}
            <button className="px-4 py-2 border border-gray-300 rounded-lg flex items-center gap-2 text-sm text-gray-700 hover:bg-gray-50">
              <span>Membership Status</span>
              <ChevronDown className="w-4 h-4 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-gray-200 overflow-hidden">
          <Table>
            <TableHeader className="bg-gray-50">
              <TableRow className="border-b-gray-200">
                <TableHead className="font-semibold text-gray-700">Customer ID</TableHead>
                <TableHead className="font-semibold text-gray-700">Customer Name</TableHead>
                <TableHead className="font-semibold text-gray-700">Phone</TableHead>
                <TableHead className="font-semibold text-gray-700">Email</TableHead>
                <TableHead className="font-semibold text-gray-700">Total Amount</TableHead>
                <TableHead className="font-semibold text-gray-700">Membership Status</TableHead>
                <TableHead className="font-semibold text-gray-700 text-center">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id} className="border-b-gray-100 hover:bg-gray-50/50 transition-colors">
                  <TableCell className="font-medium text-gray-600 py-4">{customer.id}</TableCell>
                  <TableCell className="font-medium text-gray-900 py-4">{customer.name}</TableCell>
                  <TableCell className="text-gray-600 py-4">{customer.phone}</TableCell>
                  <TableCell className="text-gray-600 py-4">{customer.email}</TableCell>
                  <TableCell className="text-gray-900 font-medium py-4">
                    {formatCurrency(customer.totalPurchases)}
                  </TableCell>
                  <TableCell className="py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {getMembership(customer.totalPurchases)}
                    </span>
                  </TableCell>
                  <TableCell className="py-4">
                    <div className="flex items-center justify-center gap-2">
                      <button className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-gray-700 transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-primary transition-colors">
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between mt-6 border-t border-gray-100 pt-4">
          <div className="text-sm text-gray-500">
            Showing 1 to {customers.length} of {customers.length} entries
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground">
            1
          </div>
        </div>

      </div>
    </div>
  );
}
