import { useState } from 'react';
import { 
  IconSearch, 
  IconPlus, 
  IconFilter, 
  IconDots, 
  IconTag, 
  IconLayoutGrid, 
  IconList,
  IconX,
  IconCheck,
  IconPencil,
  IconDeviceFloppy,
  IconAlertCircle
} from '@tabler/icons-react';
import { getInventoryRecord, type Product } from '../data/mockData';
import { useProductCatalog } from '../context/ProductCatalogContext';
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from './ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

export function ProductsPage() {
  const { products: catalogProducts, updateProduct } = useProductCatalog();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Filter states
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedStockStatus, setSelectedStockStatus] = useState<string[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productPanelMode, setProductPanelMode] = useState<'view' | 'edit'>('view');
  const [productDraft, setProductDraft] = useState({ name: '', price: '' });
  const [productSaveError, setProductSaveError] = useState<string | null>(null);
  const [productSaved, setProductSaved] = useState(false);

  // Available filter options
  const categories = ['Smartphones', 'Laptops', 'Accessories', 'Gaming', 'TVs', 'Tablets'];
  const stockStatuses = ['In Stock', 'Low Stock', 'Out of Stock'];
  const brands = ['Apple', 'Samsung', 'Sony', 'LG', 'Microsoft'];
  const getSellable = (product: Product) => getInventoryRecord(product.sku).available;

  // Toggle functions
  const toggleCategory = (category: string) => {
    setSelectedCategories(prev => 
      prev.includes(category) ? prev.filter(c => c !== category) : [...prev, category]
    );
  };

  const toggleStockStatus = (status: string) => {
    setSelectedStockStatus(prev => 
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  const toggleBrand = (brand: string) => {
    setSelectedBrands(prev => 
      prev.includes(brand) ? prev.filter(b => b !== brand) : [...prev, brand]
    );
  };

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setSelectedStockStatus([]);
    setSelectedBrands([]);
    setPriceRange({ min: '', max: '' });
  };

  const activeFilterCount = selectedCategories.length + selectedStockStatus.length + selectedBrands.length + (priceRange.min || priceRange.max ? 1 : 0);

  // Filter products
  const filteredProducts = catalogProducts.filter(product => {
    // Search filter
    if (searchQuery && !product.name.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !product.sku.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    // Category filter
    if (selectedCategories.length > 0 && !selectedCategories.includes(product.category)) {
      return false;
    }

    // Stock status filter
    if (selectedStockStatus.length > 0) {
      const sellable = getSellable(product);
      const stockStatus = sellable === 0 ? 'Out of Stock' :
                         sellable <= product.reorderThreshold ? 'Low Stock' : 'In Stock';
      if (!selectedStockStatus.includes(stockStatus)) {
        return false;
      }
    }

    // Brand filter
    if (selectedBrands.length > 0 && !selectedBrands.includes(product.brand)) {
      return false;
    }

    // Price range filter
    if (priceRange.min && product.price < parseFloat(priceRange.min)) {
      return false;
    }
    if (priceRange.max && product.price > parseFloat(priceRange.max)) {
      return false;
    }

    return true;
  });

  const openProductPanel = (product: Product, mode: 'view' | 'edit') => {
    setSelectedProduct(product);
    setProductPanelMode(mode);
    setProductDraft({ name: product.name, price: String(product.price) });
    setProductSaveError(null);
    setProductSaved(false);
  };

  const hasUnsavedChanges = Boolean(
    selectedProduct
    && (productDraft.name !== selectedProduct.name
      || Number(productDraft.price) !== selectedProduct.price),
  );

  const saveProduct = () => {
    if (!selectedProduct) return;
    const nextPrice = Number(productDraft.price);
    if (!productDraft.name.trim()) {
      setProductSaveError('Product name is required. Enter a name before saving.');
      return;
    }
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      setProductSaveError('Price must be greater than zero. Correct the value and try again.');
      return;
    }

    const updatedProduct = {
      ...selectedProduct,
      name: productDraft.name.trim(),
      price: nextPrice,
    };
    updateProduct(selectedProduct.id, {
      name: updatedProduct.name,
      price: updatedProduct.price,
    });
    setSelectedProduct(updatedProduct);
    setProductDraft({ name: updatedProduct.name, price: String(updatedProduct.price) });
    setProductSaveError(null);
    setProductSaved(true);
    setProductPanelMode('view');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1E1E1E]">Product Catalog</h1>
          <p className="text-[#4D4D4D] mt-1">Manage item definitions, pricing, and details.</p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            className="flex items-center gap-2 border-[#E5E5E5] hover:bg-[#F5F5F5] rounded-[10px] relative"
            onClick={() => setShowFilters(!showFilters)}
          >
            <IconFilter size={18} stroke={1.5} />
            Filters
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#043F79] text-white text-xs rounded-full flex items-center justify-center font-semibold">
                {activeFilterCount}
              </span>
            )}
          </Button>
          <Button className="flex items-center gap-2 bg-[#043F79] text-white hover:bg-[#032d5a] rounded-[10px]">
            <IconPlus size={18} stroke={1.5} />
            New Product
          </Button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-white rounded-[24px] p-6 border border-[#E5E5E5]">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <IconFilter size={20} stroke={1.5} className="text-[#043F79]" />
              <h3 className="font-semibold text-lg text-[#1E1E1E]">Filters</h3>
              {activeFilterCount > 0 && (
                <span className="text-sm text-[#4D4D4D]">({activeFilterCount} active)</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {activeFilterCount > 0 && (
                <button 
                  onClick={clearAllFilters}
                  className="text-sm text-[#FB2D2D] hover:underline font-medium"
                >
                  Clear All
                </button>
              )}
              <button 
                onClick={() => setShowFilters(false)}
                className="p-2 hover:bg-[#F5F5F5] rounded-[8px] transition-colors"
              >
                <IconX size={20} stroke={1.5} className="text-[#4D4D4D]" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Category Filter */}
            <div>
              <label className="block text-sm font-semibold text-[#1E1E1E] mb-3">Category</label>
              <div className="space-y-2">
                {categories.map((category) => (
                  <label 
                    key={category}
                    className="flex items-center gap-3 p-3 rounded-[10px] hover:bg-[#F5F5F5] cursor-pointer transition-colors group"
                  >
                    <div className={`w-5 h-5 rounded-[6px] border-2 flex items-center justify-center transition-all ${
                      selectedCategories.includes(category) 
                        ? 'bg-[#043F79] border-[#043F79]' 
                        : 'border-[#E5E5E5] group-hover:border-[#043F79]'
                    }`}>
                      {selectedCategories.includes(category) && (
                        <IconCheck size={14} stroke={2.5} className="text-white" />
                      )}
                    </div>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={selectedCategories.includes(category)}
                      onChange={() => toggleCategory(category)}
                    />
                    <span className="text-sm text-[#1E1E1E]">{category}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Stock Status Filter */}
            <div>
              <label className="block text-sm font-semibold text-[#1E1E1E] mb-3">Stock Status</label>
              <div className="space-y-2">
                {stockStatuses.map((status) => (
                  <label 
                    key={status}
                    className="flex items-center gap-3 p-3 rounded-[10px] hover:bg-[#F5F5F5] cursor-pointer transition-colors group"
                  >
                    <div className={`w-5 h-5 rounded-[6px] border-2 flex items-center justify-center transition-all ${
                      selectedStockStatus.includes(status) 
                        ? 'bg-[#043F79] border-[#043F79]' 
                        : 'border-[#E5E5E5] group-hover:border-[#043F79]'
                    }`}>
                      {selectedStockStatus.includes(status) && (
                        <IconCheck size={14} stroke={2.5} className="text-white" />
                      )}
                    </div>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={selectedStockStatus.includes(status)}
                      onChange={() => toggleStockStatus(status)}
                    />
                    <span className="text-sm text-[#1E1E1E]">{status}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Brand Filter */}
            <div>
              <label className="block text-sm font-semibold text-[#1E1E1E] mb-3">Brand</label>
              <div className="space-y-2">
                {brands.map((brand) => (
                  <label 
                    key={brand}
                    className="flex items-center gap-3 p-3 rounded-[10px] hover:bg-[#F5F5F5] cursor-pointer transition-colors group"
                  >
                    <div className={`w-5 h-5 rounded-[6px] border-2 flex items-center justify-center transition-all ${
                      selectedBrands.includes(brand) 
                        ? 'bg-[#043F79] border-[#043F79]' 
                        : 'border-[#E5E5E5] group-hover:border-[#043F79]'
                    }`}>
                      {selectedBrands.includes(brand) && (
                        <IconCheck size={14} stroke={2.5} className="text-white" />
                      )}
                    </div>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={selectedBrands.includes(brand)}
                      onChange={() => toggleBrand(brand)}
                    />
                    <span className="text-sm text-[#1E1E1E]">{brand}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Price Range Filter */}
            <div>
              <label className="block text-sm font-semibold text-[#1E1E1E] mb-3">Price Range</label>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-[#4D4D4D] mb-1.5">Min Price</label>
                  <input
                    type="number"
                    placeholder="$0"
                    value={priceRange.min}
                    onChange={(e) => setPriceRange(prev => ({ ...prev, min: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#E5E5E5] rounded-[8px] text-sm focus:outline-none focus:border-[#043F79] transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#4D4D4D] mb-1.5">Max Price</label>
                  <input
                    type="number"
                    placeholder="$9999"
                    value={priceRange.max}
                    onChange={(e) => setPriceRange(prev => ({ ...prev, max: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#E5E5E5] rounded-[8px] text-sm focus:outline-none focus:border-[#043F79] transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-[24px] border border-[#E5E5E5] flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="relative w-full sm:w-96">
          <IconSearch size={18} stroke={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4D4D4D]" />
          <input
            type="text"
            placeholder="Search products by name, SKU, or tag..."
            className="w-full pl-10 pr-4 py-2.5 border border-[#E5E5E5] rounded-[10px] text-sm focus:outline-none focus:border-[#043F79] transition-colors"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex bg-[#F5F5F5] p-1 rounded-[10px] gap-1">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-4 py-2 rounded-[8px] text-sm font-medium transition-all flex items-center gap-2 ${
              viewMode === 'grid' ? 'bg-white shadow-sm text-[#1E1E1E]' : 'text-[#4D4D4D] hover:text-[#1E1E1E]'
            }`}
          >
            <IconLayoutGrid size={16} stroke={1.5} />
            Grid
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-[8px] text-sm font-medium transition-all flex items-center gap-2 ${
              viewMode === 'list' ? 'bg-white shadow-sm text-[#1E1E1E]' : 'text-[#4D4D4D] hover:text-[#1E1E1E]'
            }`}
          >
            <IconList size={16} stroke={1.5} />
            List
          </button>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#4D4D4D]">
          Showing <span className="font-semibold text-[#1E1E1E]">{filteredProducts.length}</span> of <span className="font-semibold text-[#1E1E1E]">{catalogProducts.length}</span> products
        </p>
      </div>

      {/* Grid View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <div key={product.id} className="group bg-white rounded-[24px] border border-[#E5E5E5] overflow-hidden hover:shadow-lg transition-all duration-200">
              {/* Image Area */}
              <div className="aspect-[4/3] bg-[#F5F5F5] relative overflow-hidden">
                <img 
                  src={product.image} 
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="h-8 w-8 rounded-full bg-white/90 backdrop-blur flex items-center justify-center hover:bg-white transition-colors">
                        <IconDots size={16} stroke={1.5} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-white border border-[#E5E5E5] rounded-[14px]">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => openProductPanel(product, 'view')}>
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openProductPanel(product, 'edit')}>
                        Edit Details
                      </DropdownMenuItem>
                      <DropdownMenuItem>Manage Variants</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-[#FB2D2D]">Archive Product</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {/* Badges */}
                <div className="absolute top-3 left-3 flex flex-col gap-1">
                  {getSellable(product) <= product.reorderThreshold && (
                    <span className="bg-[#FB2D2D]/90 backdrop-blur text-white text-xs px-2 py-1 rounded-[6px] font-semibold">
                      {getSellable(product) === 0 ? 'Out of Stock' : 'Low Stock'}
                    </span>
                  )}
                  <span className="bg-white/90 backdrop-blur text-[#1E1E1E] text-xs px-2 py-1 rounded-[6px] font-medium">
                    {product.category}
                  </span>
                </div>
              </div>

              {/* Content Area */}
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="font-semibold text-[#1E1E1E] line-clamp-1">{product.name}</h3>
                  <p className="text-sm text-[#4D4D4D] font-mono mt-0.5">{product.sku}</p>
                </div>

                <div className="flex items-center gap-4 py-2 border-t border-[#E5E5E5] border-b">
                  <div className="flex-1">
                    <div className="text-[10px] uppercase tracking-wider text-[#4D4D4D] font-semibold">Price</div>
                    <div className="font-semibold text-[#1E1E1E]">${product.price.toFixed(2)}</div>
                  </div>
                  <div className="w-px h-8 bg-[#E5E5E5]" />
                  <div className="flex-1">
                    <div className="text-[10px] uppercase tracking-wider text-[#4D4D4D] font-semibold">Sellable</div>
                    <div className={getSellable(product) <= product.reorderThreshold ? 'text-[#FB2D2D] font-semibold' : 'text-[#1E1E1E]'}>
                      {getSellable(product)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2 text-xs text-[#4D4D4D]">
                    <IconTag size={14} stroke={1.5} />
                    <span>{product.brand}</span>
                  </div>
                  {product.variants && (
                    <div className="text-xs text-[#043F79] bg-[#043F79]/10 px-2 py-0.5 rounded-[6px] font-medium">
                      {product.variants.length} Variants
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          
          {/* Add New Card Placeholder */}
          <button className="flex flex-col items-center justify-center gap-3 bg-[#F5F5F5] rounded-[24px] border-2 border-dashed border-[#E5E5E5] hover:border-[#043F79] hover:bg-[#043F79]/5 transition-all group h-full min-h-[300px]">
            <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform text-[#4D4D4D] group-hover:text-[#043F79]">
              <IconPlus size={24} stroke={1.5} />
            </div>
            <div className="text-center">
              <div className="font-medium text-[#1E1E1E] group-hover:text-[#043F79]">Add New Product</div>
              <div className="text-sm text-[#4D4D4D] mt-1">Create a new item definition</div>
            </div>
          </button>
        </div>
      ) : (
        /* List View */
        <div className="bg-white rounded-[24px] border border-[#E5E5E5] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F5F5] border-b border-[#E5E5E5]">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-[#4D4D4D] w-[30%]">Product</th>
                  <th className="px-6 py-4 text-left font-semibold text-[#4D4D4D]">Category</th>
                  <th className="px-6 py-4 text-right font-semibold text-[#4D4D4D]">Price</th>
                  <th className="px-6 py-4 text-right font-semibold text-[#4D4D4D]">Cost</th>
                  <th className="px-6 py-4 text-right font-semibold text-[#4D4D4D]">Margin</th>
                  <th className="px-6 py-4 text-right font-semibold text-[#4D4D4D]">Sellable</th>
                  <th className="px-6 py-4 text-right font-semibold text-[#4D4D4D]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E5]">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-[#F5F5F5]/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img 
                          src={product.image} 
                          alt={product.name}
                          className="w-12 h-12 rounded-[10px] object-cover bg-[#F5F5F5] border border-[#E5E5E5]"
                        />
                        <div>
                          <div className="font-medium text-[#1E1E1E]">{product.name}</div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-[#4D4D4D]">{product.sku}</span>
                            {product.variants && (
                              <span className="text-[10px] bg-[#043F79]/10 text-[#043F79] px-1.5 py-0.5 rounded-[6px] font-medium">
                                {product.variants.length} var
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-[#1E1E1E] font-medium">{product.category}</span>
                        <span className="text-xs text-[#4D4D4D] flex items-center gap-1">
                          <IconTag size={12} stroke={1.5} />
                          {product.brand}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-[#1E1E1E]">
                      ${product.price.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-right text-[#4D4D4D]">
                      ${product.cost.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-[#00A69E]">
                      {((product.price - product.cost) / product.price * 100).toFixed(0)}%
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span className={`font-medium ${getSellable(product) <= product.reorderThreshold ? 'text-[#FB2D2D]' : 'text-[#1E1E1E]'}`}>
                          {getSellable(product)}
                        </span>
                        {getSellable(product) <= product.reorderThreshold && (
                          <span className="text-[10px] text-[#FB2D2D] bg-[#FEE2E2] px-2 py-0.5 rounded-[6px] font-medium">
                            {getSellable(product) === 0 ? 'Out of Stock' : 'Low Stock'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-[8px] transition-colors">
                            <IconDots size={18} stroke={1.5} className="text-[#4D4D4D]" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-white border border-[#E5E5E5] rounded-[14px]">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => openProductPanel(product, 'view')}>
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openProductPanel(product, 'edit')}>
                            Edit Details
                          </DropdownMenuItem>
                          <DropdownMenuItem>Manage Variants</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-[#FB2D2D]">Archive Product</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Sheet
        open={Boolean(selectedProduct)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedProduct(null);
            setProductSaveError(null);
            setProductSaved(false);
          }
        }}
      >
        <SheetContent
          side="right"
          className="w-full gap-0 border-l border-[#E5E5E5] bg-[#F5F5F5] p-0 sm:max-w-lg"
        >
          {selectedProduct && (
            <>
              <SheetHeader className="border-b border-[#E5E5E5] bg-white p-6 pr-14">
                <div className="flex flex-wrap items-center gap-2">
                  <SheetTitle className="text-xl text-[#1E1E1E]">Product Details</SheetTitle>
                  <Badge
                    className={productPanelMode === 'edit'
                      ? 'border-0 bg-[#FEF3C7] text-[#B45309]'
                      : 'border-0 bg-[#E8F0F8] text-[#043F79]'}
                  >
                    {productPanelMode === 'edit' ? 'Edit mode' : 'View mode'}
                  </Badge>
                  {productPanelMode === 'edit' && hasUnsavedChanges && (
                    <Badge variant="outline" className="border-[#FDE68A] text-[#B45309]">
                      Unsaved changes
                    </Badge>
                  )}
                </div>
                <SheetDescription>
                  View and edit are intentionally separated. Sensitive identifiers remain locked.
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
                {productSaved && (
                  <div className="rounded-[12px] border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-sm text-[#047857]">
                    Product changes saved successfully.
                  </div>
                )}

                <div className="flex items-center gap-4 rounded-[16px] border border-[#E5E5E5] bg-white p-4">
                  <img
                    src={selectedProduct.image}
                    alt=""
                    className="h-20 w-20 rounded-[12px] object-cover"
                  />
                  <div>
                    <div className="font-semibold text-[#1E1E1E]">{selectedProduct.name}</div>
                    <div className="mt-1 text-sm text-[#4D4D4D]">
                      {selectedProduct.attributes
                        ? Object.values(selectedProduct.attributes).join(' · ')
                        : 'Standard variant'}
                    </div>
                    <div className="mt-1 text-xs text-[#4D4D4D]">
                      {selectedProduct.brand} · {selectedProduct.category}
                    </div>
                  </div>
                </div>

                <div className="space-y-4 rounded-[16px] border border-[#E5E5E5] bg-white p-4">
                  <div>
                    <Label htmlFor="catalog-product-name">Product name</Label>
                    {productPanelMode === 'edit' ? (
                      <Input
                        id="catalog-product-name"
                        value={productDraft.name}
                        onChange={(event) => {
                          setProductDraft((draft) => ({ ...draft, name: event.target.value }));
                          setProductSaveError(null);
                          setProductSaved(false);
                        }}
                        className="mt-2"
                      />
                    ) : (
                      <div className="mt-2 text-sm font-medium text-[#1E1E1E]">
                        {selectedProduct.name}
                      </div>
                    )}
                  </div>

                  <div>
                    <Label>SKU</Label>
                    <div className="mt-2 rounded-[8px] bg-[#F5F5F5] px-3 py-2 font-mono text-sm text-[#1E1E1E]">
                      {selectedProduct.sku}
                    </div>
                    <p className="mt-1 text-xs text-[#4D4D4D]">
                      SKU is locked because it identifies this variant and its inventory records.
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="catalog-product-price">Price (USD)</Label>
                    {productPanelMode === 'edit' ? (
                      <Input
                        id="catalog-product-price"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={productDraft.price}
                        onChange={(event) => {
                          setProductDraft((draft) => ({ ...draft, price: event.target.value }));
                          setProductSaveError(null);
                          setProductSaved(false);
                        }}
                        className="mt-2"
                      />
                    ) : (
                      <div className="mt-2 text-sm font-medium text-[#1E1E1E]">
                        ${selectedProduct.price.toFixed(2)}
                      </div>
                    )}
                  </div>
                </div>

                {productSaveError && (
                  <div className="rounded-[12px] border border-[#FECACA] bg-[#FFF8F8] p-4">
                    <div className="flex items-start gap-2">
                      <IconAlertCircle
                        size={19}
                        stroke={1.75}
                        className="mt-0.5 shrink-0 text-[#FB2D2D]"
                      />
                      <div>
                        <div className="font-semibold text-[#1E1E1E]">Changes not saved</div>
                        <div className="mt-1 text-sm text-[#4D4D4D]">{productSaveError}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-[#E5E5E5] bg-white p-4">
                {productPanelMode === 'view' ? (
                  <Button
                    onClick={() => {
                      setProductPanelMode('edit');
                      setProductSaved(false);
                    }}
                    className="w-full bg-[#043F79] text-white hover:bg-[#032d5a]"
                  >
                    <IconPencil size={17} stroke={1.75} />
                    Edit product
                  </Button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setProductPanelMode('view');
                        setProductDraft({
                          name: selectedProduct.name,
                          price: String(selectedProduct.price),
                        });
                        setProductSaveError(null);
                      }}
                    >
                      Discard changes
                    </Button>
                    <Button
                      onClick={saveProduct}
                      disabled={!hasUnsavedChanges}
                      className="bg-[#043F79] text-white hover:bg-[#032d5a]"
                    >
                      <IconDeviceFloppy size={17} stroke={1.75} />
                      Save changes
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
