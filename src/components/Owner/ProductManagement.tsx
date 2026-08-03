import React, { useEffect, useState } from 'react';
import { Product, Category, Supplier } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { formatCurrency } from '../../lib/formatters';
import { useToast } from '../ui/Toast';
import { useLanguage } from '../../context/LanguageContext';
import { BottomSheet } from '../ui/BottomSheet';
import { ProductImageUploader } from '../ui/ProductImageUploader';
import { getResponsiveImageUrl } from '../../lib/imageUtils';
import {
  Search,
  Plus,
  Edit2,
  Package,
  AlertTriangle,
  PackageX,
  X,
  CheckCircle2,
  RefreshCw,
  Eye,
  Tag,
  DollarSign,
  TrendingUp,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';

export const ProductManagement: React.FC = () => {
  const { showToast } = useToast();
  const { language, t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'LOW' | 'OUT'>('ALL');

  // Selected product for Mobile Inspector Bottom Sheet
  const [inspectingProduct, setInspectingProduct] = useState<Product | null>(null);

  // Add / Edit Product Multi-step Wizard
  const [isAddWizardOpen, setIsAddWizardOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);

  // Category Creation Drawer
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);

  // Controlled Stock Adjustment Sheet
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode: '',
    categoryId: '',
    description: '',
    purchaseCost: '',
    sellingPrice: '',
    initialQuantity: '0',
    minStockLevel: '5',
    supplierId: '',
    imageUrl: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE'
  });

  // Stock Adjustment Form State
  const [adjustData, setAdjustData] = useState({
    newQuantity: '',
    reason: '',
    adjustmentType: 'STOCK_ADJUSTMENT' as 'STOCK_ADJUSTMENT' | 'DAMAGED' | 'LOST' | 'CORRECTION'
  });

  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prods, cats, sups] = await Promise.all([
        apiFetch<Product[]>('/products'),
        apiFetch<Category[]>('/categories'),
        apiFetch<Supplier[]>('/suppliers')
      ]);
      setProducts(prods);
      setCategories(cats);
      setSuppliers(sups);
    } catch (err: any) {
      showToast(err.message || 'Failed to load product catalog', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    setCreatingCategory(true);
    try {
      const created = await apiFetch<Category>('/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCatName.trim(), description: newCatDesc.trim() })
      });
      showToast(`Category "${created.name}" created successfully!`, 'success');
      setCategories(prev => [...prev, created]);
      setFormData(prev => ({ ...prev, categoryId: created.id }));
      setIsAddCategoryOpen(false);
      setNewCatName('');
      setNewCatDesc('');
    } catch (err: any) {
      showToast(err.message || 'Failed to create category.', 'error');
    } finally {
      setCreatingCategory(false);
    }
  };

  const openAddWizard = () => {
    setEditingProduct(null);
    setWizardStep(1);
    setFormData({
      name: '',
      sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      barcode: `880${Math.floor(10000000 + Math.random() * 90000000)}`,
      categoryId: categories[0]?.id || '',
      description: '',
      purchaseCost: '',
      sellingPrice: '',
      initialQuantity: '0',
      minStockLevel: '5',
      supplierId: suppliers[0]?.id || '',
      imageUrl: '',
      status: 'ACTIVE'
    });
    setIsAddWizardOpen(true);
  };

  const openEditWizard = (p: Product) => {
    setInspectingProduct(null);
    setEditingProduct(p);
    setWizardStep(1);
    setFormData({
      name: p.name,
      sku: p.sku,
      barcode: p.barcode,
      categoryId: p.categoryId,
      description: p.description || '',
      purchaseCost: String(p.purchaseCost || 0),
      sellingPrice: String(p.sellingPrice),
      initialQuantity: String(p.currentQuantity || 0),
      minStockLevel: String(p.minStockLevel),
      supplierId: p.supplierId || '',
      imageUrl: p.imageUrl || '',
      status: p.status
    });
    setIsAddWizardOpen(true);
  };

  const openAdjustModal = (p: Product) => {
    setInspectingProduct(null);
    setAdjustingProduct(p);
    setAdjustData({
      newQuantity: String(p.currentQuantity),
      reason: '',
      adjustmentType: 'STOCK_ADJUSTMENT'
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (editingProduct) {
        await apiFetch(`/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            ...formData,
            purchaseCost: parseFloat(formData.purchaseCost) || 0,
            sellingPrice: parseFloat(formData.sellingPrice) || 0,
            minStockLevel: parseInt(formData.minStockLevel, 10) || 5
          })
        });
        showToast(`Product "${formData.name}" updated ✓`, 'success');
      } else {
        const initQty = parseInt(formData.initialQuantity, 10) || 0;
        await apiFetch('/products', {
          method: 'POST',
          body: JSON.stringify({
            ...formData,
            initialQuantity: initQty,
            purchaseCost: parseFloat(formData.purchaseCost) || 0,
            sellingPrice: parseFloat(formData.sellingPrice) || 0,
            minStockLevel: parseInt(formData.minStockLevel, 10) || 5
          })
        });
        showToast(`Product "${formData.name}" created with ${initQty} units in stock ✓`, 'success');
      }

      setIsAddWizardOpen(false);
      setEditingProduct(null);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Failed to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStockAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct) return;
    if (!adjustData.reason.trim()) {
      showToast('Please specify a detailed reason for the stock adjustment', 'error');
      return;
    }

    setSaving(true);

    try {
      await apiFetch(`/products/${adjustingProduct.id}/stock-adjust`, {
        method: 'PATCH',
        body: JSON.stringify({
          newQuantity: parseInt(adjustData.newQuantity, 10),
          reason: adjustData.reason,
          adjustmentType: adjustData.adjustmentType
        })
      });

      showToast(`Stock for "${adjustingProduct.name}" updated to ${adjustData.newQuantity} units ✓`, 'success');
      setAdjustingProduct(null);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Failed to adjust stock', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Filtered products list
  const filteredProducts = products.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.barcode.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = selectedCategory === 'ALL' || p.categoryId === selectedCategory;

    let matchesStock = true;
    if (stockFilter === 'LOW') {
      matchesStock = p.currentQuantity <= p.minStockLevel && p.currentQuantity > 0;
    } else if (stockFilter === 'OUT') {
      matchesStock = p.currentQuantity === 0;
    }

    return matchesSearch && matchesCategory && matchesStock;
  });

  return (
    <div className="space-y-5 pb-20 md:pb-12">
      {/* Header */}
      <div className="bg-[#fcfcfb] p-5 rounded-3xl border border-[#e2e2d8] shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#2d2d2d] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#5a5a40]" />
            Products & Stock Catalog
          </h2>
          <p className="text-xs text-[#7a7a6a] mt-0.5">
            Manage product selling prices, purchase costs, inventory counts & minimum stock alerts.
          </p>
        </div>
        <button
          onClick={openAddWizard}
          className="w-full sm:w-auto bg-[#5a5a40] hover:bg-[#4a4a33] text-white text-xs px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-xs transition"
        >
          <Plus className="w-4 h-4 text-amber-300" />
          Add New Product
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-[#fcfcfb] p-3.5 rounded-2xl border border-[#e2e2d8] shadow-2xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-[#a3a395]" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search products by name, SKU, or barcode..."
            className="w-full text-xs pl-9 pr-3 py-2.5 border border-[#e2e2d8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5a5a40] bg-[#f5f5f0] text-[#2d2d2d] font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#e2e2d8]">
          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 max-w-full">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`text-xs px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap ${
                selectedCategory === 'ALL'
                  ? 'bg-[#5a5a40] text-white'
                  : 'bg-[#f5f5f0] text-[#5a5a40] hover:bg-[#e8e8df]'
              }`}
            >
              All Categories
            </button>
            {categories.map(c => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`text-xs px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap ${
                  selectedCategory === c.id
                    ? 'bg-[#5a5a40] text-white'
                    : 'bg-[#f5f5f0] text-[#5a5a40] hover:bg-[#e8e8df]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* Stock Filter Pills */}
          <div className="flex items-center bg-[#f5f5f0] p-1 rounded-xl border border-[#e2e2d8]">
            <button
              onClick={() => setStockFilter('ALL')}
              className={`text-xs px-2.5 py-1 rounded-lg font-bold transition ${
                stockFilter === 'ALL' ? 'bg-[#fcfcfb] text-[#2d2d2d] shadow-2xs' : 'text-[#7a7a6a]'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStockFilter('LOW')}
              className={`text-xs px-2.5 py-1 rounded-lg font-bold transition flex items-center gap-1 ${
                stockFilter === 'LOW' ? 'bg-amber-100 text-amber-900 shadow-2xs' : 'text-[#7a7a6a]'
              }`}
            >
              Low
            </button>
            <button
              onClick={() => setStockFilter('OUT')}
              className={`text-xs px-2.5 py-1 rounded-lg font-bold transition flex items-center gap-1 ${
                stockFilter === 'OUT' ? 'bg-red-100 text-red-900 shadow-2xs' : 'text-[#7a7a6a]'
              }`}
            >
              Out
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE CARD GRID LIST */}
      {loading ? (
        <div className="p-12 text-center text-[#7a7a6a] text-xs">Loading product catalog...</div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-12 text-center bg-[#fcfcfb] rounded-3xl border border-[#e2e2d8] text-[#a3a395] space-y-2">
          <Package className="w-8 h-8 text-[#a3a395] mx-auto" />
          <p className="text-sm font-bold text-[#2d2d2d]">No products found.</p>
          <p className="text-xs text-[#7a7a6a]">Try adjusting your search or category filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredProducts.map(p => {
            const unitProfit = p.sellingPrice - p.purchaseCost;
            const isLow = p.currentQuantity <= p.minStockLevel && p.currentQuantity > 0;
            const isOut = p.currentQuantity === 0;

            return (
              <div
                key={p.id}
                onClick={() => setInspectingProduct(p)}
                className="bg-[#fcfcfb] rounded-2xl border border-[#e2e2d8] p-3.5 hover:border-[#5a5a40] shadow-2xs hover:shadow-sm transition cursor-pointer flex flex-col justify-between group relative overflow-hidden"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={getResponsiveImageUrl(p.imageUrl, 'thumb', p.name)}
                      alt={p.name}
                      loading="lazy"
                      decoding="async"
                      className="w-14 h-14 rounded-xl object-cover border border-[#e2e2d8] bg-[#f5f5f0] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] bg-[#f5f5f0] text-[#5a5a40] px-2 py-0.5 rounded-md font-bold truncate">
                          {p.categoryName || 'General'}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isOut
                              ? 'bg-red-100 text-red-800'
                              : isLow
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isOut ? '● Out' : isLow ? '● Low Stock' : '● In Stock'}
                        </span>
                      </div>
                      <h4 className="font-serif font-bold text-[#2d2d2d] text-xs line-clamp-2 leading-snug">
                        {p.name}
                      </h4>
                    </div>
                  </div>

                  {/* Stock & Pricing */}
                  <div className="bg-[#f5f5f0] p-2.5 rounded-xl border border-[#e2e2d8] grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-[#7a7a6a] uppercase font-bold block">Selling Price</span>
                      <span className="font-mono font-bold text-[#2d2d2d]">{formatCurrency(p.sellingPrice)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#7a7a6a] uppercase font-bold block">Stock Level</span>
                      <span
                        className={`font-mono font-bold ${
                          isOut ? 'text-red-700' : isLow ? 'text-amber-800' : 'text-[#5a5a40]'
                        }`}
                      >
                        {p.currentQuantity} units
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-[#e2e2d8] flex items-center justify-between text-[11px] text-[#7a7a6a]">
                  <span>Cost: {formatCurrency(p.purchaseCost)}</span>
                  <span className="font-bold text-emerald-800 flex items-center gap-0.5">
                    +{formatCurrency(unitProfit)} profit
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PRODUCT DETAILS INSPECTOR BOTTOM SHEET */}
      {inspectingProduct && (
        <BottomSheet
          isOpen={!!inspectingProduct}
          onClose={() => setInspectingProduct(null)}
          title="Product Details & Actions"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-4 bg-[#f5f5f0] p-3 rounded-2xl border border-[#e2e2d8]">
              <img
                src={getResponsiveImageUrl(inspectingProduct.imageUrl, 'detail', inspectingProduct.name)}
                alt={inspectingProduct.name}
                loading="lazy"
                decoding="async"
                className="w-16 h-16 rounded-xl object-cover border border-[#e2e2d8]"
              />
              <div>
                <h3 className="font-serif font-bold text-[#2d2d2d] text-sm">{inspectingProduct.name}</h3>
                <p className="text-xs text-[#7a7a6a]">Category: {inspectingProduct.categoryName}</p>
                <div className="flex gap-2 text-[10px] font-mono text-[#5a5a40] mt-1">
                  <span>SKU: {inspectingProduct.sku}</span>
                  <span>•</span>
                  <span>Barcode: {inspectingProduct.barcode}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#fcfcfb] p-3 rounded-xl border border-[#e2e2d8]">
                <span className="text-[10px] text-[#7a7a6a] uppercase font-bold block">Selling Price</span>
                <span className="text-base font-mono font-bold text-[#2d2d2d]">
                  {formatCurrency(inspectingProduct.sellingPrice)}
                </span>
              </div>

              <div className="bg-[#fcfcfb] p-3 rounded-xl border border-[#e2e2d8]">
                <span className="text-[10px] text-[#7a7a6a] uppercase font-bold block">Purchase Cost</span>
                <span className="text-base font-mono font-semibold text-[#5a5a40]">
                  {formatCurrency(inspectingProduct.purchaseCost)}
                </span>
              </div>

              <div className="bg-[#fcfcfb] p-3 rounded-xl border border-[#e2e2d8]">
                <span className="text-[10px] text-[#7a7a6a] uppercase font-bold block">Profit Margin / Unit</span>
                <span className="text-base font-mono font-bold text-emerald-800">
                  +{formatCurrency(inspectingProduct.sellingPrice - inspectingProduct.purchaseCost)}
                </span>
              </div>

              <div className="bg-[#fcfcfb] p-3 rounded-xl border border-[#e2e2d8]">
                <span className="text-[10px] text-[#7a7a6a] uppercase font-bold block">Available Stock</span>
                <span className="text-base font-mono font-bold text-[#2d2d2d]">
                  {inspectingProduct.currentQuantity} units
                </span>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={() => openAdjustModal(inspectingProduct)}
                className="flex-1 bg-[#f5f5f0] hover:bg-[#e8e8df] text-[#2d2d2d] border border-[#e2e2d8] py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <RefreshCw className="w-4 h-4 text-amber-800" />
                Adjust Stock
              </button>
              <button
                onClick={() => openEditWizard(inspectingProduct)}
                className="flex-1 bg-[#5a5a40] hover:bg-[#4a4a33] text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-xs"
              >
                <Edit2 className="w-4 h-4" />
                Edit Details
              </button>
            </div>
          </div>
        </BottomSheet>
      )}

      {/* MULTI-STEP ADD/EDIT PRODUCT WIZARD */}
      <BottomSheet
        isOpen={isAddWizardOpen}
        onClose={() => setIsAddWizardOpen(false)}
        title={editingProduct ? `Edit Product: ${editingProduct.name}` : 'Create Product Wizard'}
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          {/* Step Indicator */}
          <div className="flex items-center justify-between border-b border-[#e2e2d8] pb-3 text-xs font-bold text-[#5a5a40]">
            <span className={wizardStep === 1 ? 'text-[#2d2d2d] underline' : ''}>1. Basic Info</span>
            <span className={wizardStep === 2 ? 'text-[#2d2d2d] underline' : ''}>2. Price & Stock</span>
            <span className={wizardStep === 3 ? 'text-[#2d2d2d] underline' : ''}>3. Image & Details</span>
          </div>

          {/* Step 1: Basic Info */}
          {wizardStep === 1 && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Debre Damo Wooden Processional Cross"
                  className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl focus:ring-2 focus:ring-[#5a5a40] bg-[#f5f5f0]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-[#5a5a40] uppercase">Category</label>
                  <button
                    type="button"
                    onClick={() => setIsAddCategoryOpen(true)}
                    className="text-[11px] font-bold text-amber-800 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Create Category
                  </button>
                </div>
                <select
                  value={formData.categoryId}
                  onChange={e => setFormData({ ...formData, categoryId: e.target.value })}
                  className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl focus:ring-2 focus:ring-[#5a5a40] bg-[#f5f5f0]"
                >
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">SKU Code</label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={e => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl font-mono bg-[#f5f5f0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Barcode</label>
                  <input
                    type="text"
                    required
                    value={formData.barcode}
                    onChange={e => setFormData({ ...formData, barcode: e.target.value })}
                    className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl font-mono bg-[#f5f5f0]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className="w-full bg-[#5a5a40] text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 mt-2"
              >
                Next: Pricing & Stock <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Step 2: Pricing & Stock */}
          {wizardStep === 2 && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Purchase Cost (ETB)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.purchaseCost}
                    onChange={e => setFormData({ ...formData, purchaseCost: e.target.value })}
                    placeholder="0.00"
                    className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl font-mono bg-[#f5f5f0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Selling Price (ETB)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.sellingPrice}
                    onChange={e => setFormData({ ...formData, sellingPrice: e.target.value })}
                    placeholder="0.00"
                    className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl font-mono font-bold bg-[#f5f5f0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">
                    {!editingProduct ? 'Initial Stock Quantity (ብዛት)' : 'Current Stock Quantity'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={!!editingProduct}
                    value={!editingProduct ? formData.initialQuantity : String(editingProduct.currentQuantity)}
                    onChange={e => setFormData({ ...formData, initialQuantity: e.target.value })}
                    placeholder="0"
                    className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl font-mono font-bold bg-[#f5f5f0] disabled:opacity-75"
                  />
                  {!editingProduct && (
                    <p className="text-[10px] text-[#7a7a6a] mt-0.5">
                      Starting quantity in stock
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Min Alert Threshold</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.minStockLevel}
                    onChange={e => setFormData({ ...formData, minStockLevel: e.target.value })}
                    className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className="flex-1 bg-[#f5f5f0] text-[#2d2d2d] py-2.5 rounded-xl text-xs font-bold border border-[#e2e2d8]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className="flex-1 bg-[#5a5a40] text-white py-2.5 rounded-xl text-xs font-bold"
                >
                  Next: Images & Supplier
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Images & Supplier */}
          {wizardStep === 3 && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Supplier</label>
                <select
                  value={formData.supplierId}
                  onChange={e => setFormData({ ...formData, supplierId: e.target.value })}
                  className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
                >
                  <option value="">No Supplier Selected</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <ProductImageUploader
                value={formData.imageUrl}
                onChange={url => setFormData({ ...formData, imageUrl: url })}
                label="Product Photo (የዕቃው ፎቶ)"
              />

              <div>
                <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Product description..."
                  className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
                ></textarea>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className="flex-1 bg-[#f5f5f0] text-[#2d2d2d] py-2.5 rounded-xl text-xs font-bold border border-[#e2e2d8]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-[#5a5a40] text-white py-2.5 rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Product ✓'}
                </button>
              </div>
            </div>
          )}
        </form>
      </BottomSheet>

      {/* CONTROLLED STOCK ADJUSTMENT SHEET */}
      {adjustingProduct && (
        <BottomSheet
          isOpen={!!adjustingProduct}
          onClose={() => setAdjustingProduct(null)}
          title="Controlled Stock Adjustment"
        >
          <form onSubmit={handleSaveStockAdjustment} className="space-y-4">
            <div className="bg-[#f5f5f0] p-3 rounded-xl border border-[#e2e2d8] text-xs">
              <p className="font-bold text-[#2d2d2d]">{adjustingProduct.name}</p>
              <p className="text-[#7a7a6a]">Current System Stock: <span className="font-mono font-bold text-[#2d2d2d]">{adjustingProduct.currentQuantity} units</span></p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">New Actual Quantity</label>
              <input
                type="number"
                min="0"
                required
                value={adjustData.newQuantity}
                onChange={e => setAdjustData({ ...adjustData, newQuantity: e.target.value })}
                className="w-full text-lg font-mono font-bold p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Reason Type</label>
              <select
                value={adjustData.adjustmentType}
                onChange={e => setAdjustData({ ...adjustData, adjustmentType: e.target.value as any })}
                className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
              >
                <option value="STOCK_ADJUSTMENT">Physical Count Correction</option>
                <option value="DAMAGED">Damaged / Broken Goods</option>
                <option value="LOST">Lost Item</option>
                <option value="CORRECTION">Data Entry Correction</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Mandatory Audit Note</label>
              <textarea
                required
                rows={2}
                value={adjustData.reason}
                onChange={e => setAdjustData({ ...adjustData, reason: e.target.value })}
                placeholder="Detailed reason for inventory change..."
                className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
              ></textarea>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#e2e2d8]">
              <button
                type="button"
                onClick={() => setAdjustingProduct(null)}
                className="px-4 py-2 border border-[#e2e2d8] text-xs font-bold rounded-xl hover:bg-[#f5f5f0]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#5a5a40] text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-50"
              >
                {saving ? 'Updating...' : 'Confirm Stock Adjustment ✓'}
              </button>
            </div>
          </form>
        </BottomSheet>
      )}

      {/* Category Creation Drawer */}
      <BottomSheet
        isOpen={isAddCategoryOpen}
        onClose={() => setIsAddCategoryOpen(false)}
        title="Create New Product Category"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Category Name</label>
            <input
              type="text"
              required
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              placeholder="e.g. Traditional Vestments & Robes"
              className="w-full text-xs p-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Description (Optional)</label>
            <textarea
              rows={3}
              value={newCatDesc}
              onChange={e => setNewCatDesc(e.target.value)}
              placeholder="Brief description of products in this category..."
              className="w-full text-xs p-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500"
            ></textarea>
          </div>

          <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddCategoryOpen(false)}
              className="px-4 py-2 border border-stone-300 text-stone-700 text-xs font-semibold rounded-xl hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingCategory}
              className="px-5 py-2 bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-50"
            >
              {creatingCategory ? 'Creating...' : 'Create Category ✓'}
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};
