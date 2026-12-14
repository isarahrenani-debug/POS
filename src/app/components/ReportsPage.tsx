import { useState } from 'react';
import { Calendar, Download, FileText, DollarSign, TrendingUp, Package, Users } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { sales, topProducts } from '../data/mockData';
import { useProductCatalog } from '../context/ProductCatalogContext';

export function ReportsPage() {
  const { products } = useProductCatalog();
  const [dateRange, setDateRange] = useState('7days');
  const [reportType, setReportType] = useState('sales');
  const completedSales = sales.filter((sale) => sale.status === 'Completed');
  const recordedRevenue = completedSales.reduce((total, sale) => total + sale.subtotal, 0);
  const recordedItems = completedSales.reduce(
    (total, sale) => total + sale.items.reduce((sum, item) => sum + item.quantity, 0),
    0,
  );
  const recordedProfit = completedSales.reduce(
    (total, sale) => total + sale.items.reduce((sum, item) => {
      const product = products.find((candidate) => candidate.id === item.productId);
      return sum + item.price * item.quantity - item.discount - (product?.cost ?? 0) * item.quantity;
    }, 0),
    0,
  );
  const recordedCustomers = new Set(
    completedSales.map((sale) => sale.customerName).filter(Boolean),
  ).size;
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);

  const monthlySalesData = [
    { month: 'Jul 2021', sales: 5180, profit: 1295 },
    { month: 'Aug 2021', sales: 5720, profit: 1430 },
    { month: 'Sep 2021', sales: 6340, profit: 1585 },
    { month: 'Oct 2021', sales: 5890, profit: 1472.5 },
    { month: 'Nov 2021', sales: 6920, profit: 1730 },
    { month: 'Dec 2021', sales: recordedRevenue, profit: recordedProfit }
  ];

  const categoryData = completedSales
    .flatMap((sale) => sale.items)
    .reduce<Array<{ category: string; revenue: number; items: number }>>((categories, item) => {
      const product = products.find((candidate) => candidate.id === item.productId);
      const category = product?.category ?? 'Other';
      const existing = categories.find((entry) => entry.category === category);
      const revenue = item.price * item.quantity - item.discount;
      if (existing) {
        existing.revenue += revenue;
        existing.items += item.quantity;
      } else {
        categories.push({ category, revenue, items: item.quantity });
      }
      return categories;
    }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-600 mt-1">Generate and export business reports</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
          <Download className="w-4 h-4" />
          Export Report
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="sales">Sales Report</option>
              <option value="profit">Profit & Margin</option>
              <option value="inventory">Inventory Turnover</option>
              <option value="staff">Staff Performance</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Date Range</label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="7days">Dec 18–24, 2021</option>
              <option value="30days">December 2021</option>
              <option value="3months">Oct–Dec 2021</option>
              <option value="6months">Jul–Dec 2021</option>
              <option value="year">Year 2021</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Export Format</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary">
              <option value="pdf">PDF</option>
              <option value="excel">Excel</option>
              <option value="csv">CSV</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quick Stats - Updated to White Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-[#00A69E]/10 rounded-lg">
                <DollarSign className="w-6 h-6 text-[#00A69E]" />
            </div>
            <span className="text-sm text-[#4D4D4D] bg-[#F5F5F5] px-2 py-1 rounded-full font-medium">2021</span>
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-1">{formatCurrency(recordedRevenue)}</div>
          <div className="text-sm text-gray-500">Recorded Revenue</div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-[#00A69E]/10 rounded-lg">
                <TrendingUp className="w-6 h-6 text-[#00A69E]" />
            </div>
            <span className="text-sm text-[#4D4D4D] bg-[#F5F5F5] px-2 py-1 rounded-full font-medium">2021</span>
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-1">{formatCurrency(recordedProfit)}</div>
          <div className="text-sm text-gray-500">Gross Profit</div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-blue-50 rounded-lg">
                <Package className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-sm text-[#4D4D4D] bg-[#F5F5F5] px-2 py-1 rounded-full font-medium">2021</span>
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-1">{recordedItems}</div>
          <div className="text-sm text-gray-500">Items Sold</div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
             <div className="p-2 bg-[#E95252]/10 rounded-lg">
                <Users className="w-6 h-6 text-[#E95252]" />
             </div>
            <span className="text-sm text-[#4D4D4D] bg-[#F5F5F5] px-2 py-1 rounded-full font-medium">2021</span>
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-1">{recordedCustomers}</div>
          <div className="text-sm text-gray-500">Customers</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales & Profit Trend */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 min-w-0">
          <div className="mb-4">
            <h3 className="font-semibold text-gray-900">Sales & Profit Trend</h3>
            <p className="text-sm text-gray-600">2021 monthly performance overview</p>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySalesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value/1000}k`} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="sales" stroke="#be123c" strokeWidth={2} name="Sales" dot={false} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="profit" stroke="#00A69E" strokeWidth={2} name="Profit" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Performance */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 min-w-0">
          <div className="mb-4">
            <h3 className="font-semibold text-gray-900">Revenue by Category</h3>
            <p className="text-sm text-gray-600">Category breakdown</p>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="category" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value/1000}k`} />
                <Tooltip cursor={{fill: '#f9fafb'}} />
                <Bar dataKey="revenue" fill="#be123c" radius={[4, 4, 0, 0]} name="Revenue" barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Tables */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">Top Performing Products</h3>
          <p className="text-sm text-gray-600">Best sellers this month</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Product</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Units Sold</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Revenue</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Profit</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {topProducts.map((product, index) => {
                const catalogProduct = products.find((candidate) => candidate.name === product.name);
                const profit = product.revenue - (catalogProduct?.cost ?? 0) * product.sales;
                const margin = product.revenue > 0 ? (profit / product.revenue) * 100 : 0;
                
                return (
                  <tr key={index} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">{product.name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{product.sales}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">{formatCurrency(product.revenue)}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-[#00A69E]">{formatCurrency(profit)}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-[#00A69E]/10 text-[#00A69E]">
                        {margin.toFixed(0)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Options */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <h3 className="font-semibold text-gray-900 mb-4">Quick Export Options</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-primary/50 hover:bg-primary/5 transition-all group">
            <FileText className="w-6 h-6 text-gray-400 group-hover:text-primary transition-colors" />
            <div className="text-left">
              <div className="font-semibold text-gray-900 group-hover:text-primary transition-colors">Sales Summary</div>
              <div className="text-xs text-gray-500">Export PDF</div>
            </div>
          </button>
          <button className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-primary/50 hover:bg-primary/5 transition-all group">
            <FileText className="w-6 h-6 text-gray-400 group-hover:text-primary transition-colors" />
            <div className="text-left">
              <div className="font-semibold text-gray-900 group-hover:text-primary transition-colors">Tax Report</div>
              <div className="text-xs text-gray-500">Export Excel</div>
            </div>
          </button>
          <button className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-primary/50 hover:bg-primary/5 transition-all group">
            <FileText className="w-6 h-6 text-gray-400 group-hover:text-primary transition-colors" />
            <div className="text-left">
              <div className="font-semibold text-gray-900 group-hover:text-primary transition-colors">Inventory Report</div>
              <div className="text-xs text-gray-500">Export CSV</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
