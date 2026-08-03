import React, { useEffect, useState } from 'react';
import { Purchase, Product, Supplier, ShopSettings } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { useToast } from '../ui/Toast';
import { BottomSheet } from '../ui/BottomSheet';
import {
  Truck,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileText,
  DollarSign,
  UserCheck,
  Calendar,
  X,
  Search,
  ChevronRight,
  ShieldCheck,
  Trash2
} from 'lucide-react';

export const PurchaseManagement: React.FC = () => {
  const { showToast } = useToast();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');

  // Modals
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [reviewingPurchase, setReviewingPurchase] = useState<Purchase | null>(null);

  // Supplier Management & Editing
  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false);
  const [isManageSuppliersOpen, setIsManageSuppliersOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [newSupName, setNewSupName] = useState('');
  const [newSupContact, setNewSupContact] = useState('');
  const [newSupPhone, setNewSupPhone] = useState('');
  const [newSupEmail, setNewSupEmail] = useState('');
  const [creatingSupplier, setCreatingSupplier] = useState(false);

  // New Purchase Form
  const [supplierId, setSupplierId] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [purchaseItems, setPurchaseItems] = useState<
    { productId: string; productName: string; quantity: number; unitCost: number }[]
  >([]);

  // Item selector helpers
  const [selectedProductId, setSelectedProductId] = useState('');
  const [itemQty, setItemQty] = useState('10');
  const [itemCost, setItemCost] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [purs, prods, sups, sData] = await Promise.all([
        apiFetch<Purchase[]>('/purchases'),
        apiFetch<Product[]>('/products'),
        apiFetch<Supplier[]>('/suppliers'),
        apiFetch<ShopSettings>('/settings')
      ]);
      setPurchases(purs);
      setProducts(prods);
      setSuppliers(sups);
      setSettings(sData);
      if (sups.length > 0 && !supplierId) setSupplierId(sups[0].id);
    } catch (err: any) {
      showToast(err.message || 'Failed to load purchase orders', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupName.trim()) return;

    setCreatingSupplier(true);
    try {
      if (editingSupplier) {
        const updated = await apiFetch<Supplier>(`/suppliers/${editingSupplier.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: newSupName.trim(),
            contactPerson: newSupContact.trim(),
            phone: newSupPhone.trim(),
            email: newSupEmail.trim()
          })
        });
        showToast(`Supplier "${updated.name}" updated ✓`, 'success');
        setSuppliers(prev => prev.map(s => s.id === updated.id ? updated : s));
      } else {
        const created = await apiFetch<Supplier>('/suppliers', {
          method: 'POST',
          body: JSON.stringify({
            name: newSupName.trim(),
            contactPerson: newSupContact.trim(),
            phone: newSupPhone.trim(),
            email: newSupEmail.trim()
          })
        });
        showToast(`Supplier "${created.name}" created successfully!`, 'success');
        setSuppliers(prev => [...prev, created]);
        setSupplierId(created.id);
      }
      setIsAddSupplierOpen(false);
      setEditingSupplier(null);
      setNewSupName('');
      setNewSupContact('');
      setNewSupPhone('');
      setNewSupEmail('');
    } catch (err: any) {
      showToast(err.message || 'Failed to save supplier.', 'error');
    } finally {
      setCreatingSupplier(false);
    }
  };

  const handleDeleteSupplier = async (sup: Supplier) => {
    if (!confirm(`Are you sure you want to delete supplier "${sup.name}"?`)) return;

    try {
      await apiFetch(`/suppliers/${sup.id}`, { method: 'DELETE' });
      showToast(`Supplier "${sup.name}" deleted successfully`, 'info');
      setSuppliers(prev => prev.filter(s => s.id !== sup.id));
      if (supplierId === sup.id) {
        setSupplierId(suppliers.find(s => s.id !== sup.id)?.id || '');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to delete supplier', 'error');
    }
  };

  const openRegisterModal = () => {
    setPurchaseItems([]);
    setInvoiceNumber(`INV-${Math.floor(1000 + Math.random() * 9000)}`);
    setNotes('');
    setIsRegisterModalOpen(true);
  };

  const handleAddPurchaseItem = () => {
    if (!selectedProductId) return;
    const prod = products.find(p => p.id === selectedProductId);
    if (!prod) return;

    const qty = parseInt(itemQty, 10);
    const cost = parseFloat(itemCost || String(prod.purchaseCost));

    if (isNaN(qty) || qty <= 0 || isNaN(cost) || cost < 0) {
      showToast('Please enter a valid positive quantity and unit cost', 'error');
      return;
    }

    setPurchaseItems([
      ...purchaseItems,
      {
        productId: prod.id,
        productName: prod.name,
        quantity: qty,
        unitCost: cost
      }
    ]);

    setSelectedProductId('');
    setItemQty('10');
    setItemCost('');
  };

  const removeItem = (index: number) => {
    setPurchaseItems(purchaseItems.filter((_, i) => i !== index));
  };

  const handleRegisterPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) {
      showToast('Please select a supplier', 'error');
      return;
    }
    if (purchaseItems.length === 0) {
      showToast('Please add at least one product to the purchase order', 'error');
      return;
    }

    setSubmitting(true);

    try {
      const res = await apiFetch<{ message: string }>('/purchases', {
        method: 'POST',
        body: JSON.stringify({
          supplierId,
          purchaseDate,
          paymentMethod,
          invoiceNumber,
          notes,
          items: purchaseItems
        })
      });

      showToast(res.message || 'Purchase order registered ✓ Waiting for approval', 'success');
      setIsRegisterModalOpen(false);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Failed to register purchase order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprovePurchase = async (purId: string) => {
    setSubmitting(true);

    try {
      const res = await apiFetch<{ message: string }>(`/purchases/${purId}/approve`, {
        method: 'POST'
      });

      showToast(res.message || 'Purchase approved ✓ Stock updated in POS', 'success');
      setReviewingPurchase(null);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Failed to approve purchase order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectPurchase = async (purId: string, purStatus?: string) => {
    if (purStatus === 'APPROVED') {
      const confirmReversal = confirm(
        'Warning: This purchase is currently APPROVED. Rejecting it will reverse and subtract the product stock that was added during approval. Continue?'
      );
      if (!confirmReversal) return;
    }

    setSubmitting(true);

    try {
      const res = await apiFetch<{ message: string }>(`/purchases/${purId}/reject`, { method: 'POST' });
      showToast(res.message || 'Purchase order rejected and stock updated', 'info');
      setReviewingPurchase(null);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Failed to reject purchase order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredPurchases = purchases.filter(
    p => statusFilter === 'ALL' || p.status === statusFilter
  );

  return (
    <div className="space-y-5 pb-20 md:pb-12">
      {/* Top Banner */}
      <div className="bg-[#fcfcfb] p-5 rounded-3xl border border-[#e2e2d8] shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#2d2d2d] flex items-center gap-2">
            <Truck className="w-5 h-5 text-[#5a5a40]" />
            Purchases & Stock Approvals
          </h2>
          <p className="text-xs text-[#7a7a6a] mt-0.5">
            Register shipments from suppliers. <span className="font-bold text-[#2d2d2d]">Stock rule:</span> Items enter sellable inventory only upon Owner Approval.
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setIsManageSuppliersOpen(true)}
            className="w-1/2 sm:w-auto bg-[#f5f5f0] hover:bg-[#e8e8df] text-[#2d2d2d] text-xs px-3 py-2.5 rounded-xl font-bold border border-[#e2e2d8] flex items-center justify-center gap-1.5 transition"
          >
            Manage Suppliers
          </button>
          <button
            onClick={openRegisterModal}
            className="w-1/2 sm:w-auto bg-[#5a5a40] hover:bg-[#4a4a33] text-white text-xs px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-xs transition"
          >
            <Plus className="w-4 h-4 text-amber-300" />
            Register New Purchase
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1.5 bg-[#fcfcfb] p-1.5 rounded-2xl border border-[#e2e2d8] overflow-x-auto no-scrollbar">
        <button
          onClick={() => setStatusFilter('ALL')}
          className={`text-xs px-3 py-1.5 rounded-xl font-bold transition whitespace-nowrap ${
            statusFilter === 'ALL' ? 'bg-[#5a5a40] text-white' : 'text-[#5a5a40] hover:bg-[#f5f5f0]'
          }`}
        >
          All Purchases
        </button>
        <button
          onClick={() => setStatusFilter('PENDING')}
          className={`text-xs px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
            statusFilter === 'PENDING' ? 'bg-amber-100 text-amber-950 border border-amber-300' : 'text-[#5a5a40] hover:bg-[#f5f5f0]'
          }`}
        >
          <Clock className="w-3.5 h-3.5 text-amber-800" />
          Pending ({purchases.filter(p => p.status === 'PENDING').length})
        </button>
        <button
          onClick={() => setStatusFilter('APPROVED')}
          className={`text-xs px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
            statusFilter === 'APPROVED' ? 'bg-emerald-100 text-emerald-950 border border-emerald-300' : 'text-[#5a5a40] hover:bg-[#f5f5f0]'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-800" />
          Approved ({purchases.filter(p => p.status === 'APPROVED').length})
        </button>
      </div>

      {/* Purchases List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-8 text-center text-[#7a7a6a] text-xs">Loading purchase records...</div>
        ) : filteredPurchases.length === 0 ? (
          <div className="p-12 text-center bg-[#fcfcfb] rounded-3xl border border-[#e2e2d8] text-[#a3a395] space-y-2">
            <Truck className="w-8 h-8 text-[#a3a395] mx-auto" />
            <p className="text-sm font-bold text-[#2d2d2d]">No purchase orders found.</p>
          </div>
        ) : (
          filteredPurchases.map(p => (
            <div
              key={p.id}
              onClick={() => setReviewingPurchase(p)}
              className="bg-[#fcfcfb] rounded-2xl border border-[#e2e2d8] p-4 shadow-2xs hover:border-[#5a5a40] transition cursor-pointer flex flex-col sm:flex-row justify-between sm:items-center gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs text-[#2d2d2d]">{p.purchaseNumber}</span>
                  {p.status === 'PENDING' && (
                    <span className="bg-amber-100 text-amber-950 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-300 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-800" /> Pending Approval
                    </span>
                  )}
                  {p.status === 'APPROVED' && (
                    <span className="bg-emerald-100 text-emerald-950 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-800" /> Approved
                    </span>
                  )}
                </div>
                <div className="text-xs font-bold text-[#2d2d2d]">{p.supplierName}</div>
                <div className="text-[11px] text-[#7a7a6a]">
                  Date: {p.purchaseDate} • Payment: {p.paymentMethod}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#e2e2d8]">
                <div className="text-right">
                  <div className="text-sm font-mono font-bold text-[#2d2d2d]">{p.totalCost.toFixed(2)} ETB</div>
                  <div className="text-[10px] text-[#7a7a6a]">{p.items.length} product types</div>
                </div>

                {p.status === 'PENDING' ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setReviewingPurchase(p);
                    }}
                    className="bg-[#5a5a40] text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs hover:bg-[#4a4a33] transition flex items-center gap-1"
                  >
                    Review <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <ChevronRight className="w-5 h-5 text-[#a3a395]" />
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* REGISTER NEW PURCHASE BOTTOM SHEET */}
      <BottomSheet
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        title="Register Supplier Purchase"
      >
        <form onSubmit={handleRegisterPurchase} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-[#5a5a40] uppercase">Supplier</label>
                <button
                  type="button"
                  onClick={() => setIsAddSupplierOpen(true)}
                  className="text-[11px] font-bold text-amber-800 hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add Supplier
                </button>
              </div>
              <select
                value={supplierId}
                onChange={e => setSupplierId(e.target.value)}
                className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
              >
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Date</label>
              <input
                type="date"
                required
                value={purchaseDate}
                onChange={e => setPurchaseDate(e.target.value)}
                className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value)}
                className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
              >
                {(settings?.paymentMethods || ['Bank Transfer', 'Cash', 'Telebirr', 'Check', 'Card']).map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Add Item Builder */}
          <div className="border border-[#e2e2d8] rounded-2xl p-3 bg-[#f5f5f0] space-y-2">
            <span className="text-[11px] font-bold text-[#5a5a40] uppercase block">Add Items to Purchase</span>
            <div>
              <select
                value={selectedProductId}
                onChange={e => {
                  setSelectedProductId(e.target.value);
                  const p = products.find(prod => prod.id === e.target.value);
                  if (p) setItemCost(String(p.purchaseCost));
                }}
                className="w-full text-xs p-2 border border-[#e2e2d8] rounded-xl bg-white"
              >
                <option value="">Select product...</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stock: {p.currentQuantity})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min="1"
                placeholder="Qty"
                value={itemQty}
                onChange={e => setItemQty(e.target.value)}
                className="text-xs p-2 border border-[#e2e2d8] rounded-xl bg-white font-mono font-bold"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Cost/Unit (ETB)"
                value={itemCost}
                onChange={e => setItemCost(e.target.value)}
                className="text-xs p-2 border border-[#e2e2d8] rounded-xl bg-white font-mono"
              />
              <button
                type="button"
                onClick={handleAddPurchaseItem}
                className="bg-[#2d2d25] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>

            {purchaseItems.length > 0 && (
              <div className="mt-2 space-y-1 bg-white p-2 rounded-xl border border-[#e2e2d8] divide-y divide-[#e2e2d8] text-xs">
                {purchaseItems.map((item, idx) => (
                  <div key={idx} className="py-1 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-[#2d2d2d]">{item.productName}</span>
                      <p className="text-[10px] text-[#7a7a6a] font-mono">
                        {item.quantity} x {item.unitCost.toFixed(2)} ETB = {(item.quantity * item.unitCost).toFixed(2)} ETB
                      </p>
                    </div>
                    <button type="button" onClick={() => removeItem(idx)} className="text-red-500 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#e2e2d8]">
            <button
              type="button"
              onClick={() => setIsRegisterModalOpen(false)}
              className="px-4 py-2 border border-[#e2e2d8] text-xs font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#5a5a40] text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-50"
            >
              {submitting ? 'Registering...' : 'Submit Purchase Order (Pending) ✓'}
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* REVIEW & APPROVE PURCHASE BOTTOM SHEET */}
      {reviewingPurchase && (
        <BottomSheet
          isOpen={!!reviewingPurchase}
          onClose={() => setReviewingPurchase(null)}
          title={`Purchase Order: ${reviewingPurchase.purchaseNumber}`}
        >
          <div className="space-y-4">
            <div className="bg-[#f5f5f0] p-3 rounded-2xl border border-[#e2e2d8] text-xs space-y-1">
              <p className="font-bold text-[#2d2d2d]">Supplier: {reviewingPurchase.supplierName}</p>
              <p className="text-[#7a7a6a]">Date: {reviewingPurchase.purchaseDate} • Ref: {reviewingPurchase.invoiceNumber || 'N/A'}</p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-[#5a5a40] uppercase block">Ordered Products</span>
              <div className="bg-[#fcfcfb] rounded-2xl border border-[#e2e2d8] overflow-hidden divide-y divide-[#e2e2d8] text-xs">
                {reviewingPurchase.items.map(item => (
                  <div key={item.id} className="p-3 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-[#2d2d2d]">{item.productName}</div>
                      <div className="text-[11px] text-[#7a7a6a]">
                        Qty: <span className="font-bold text-emerald-800 font-mono">+{item.quantity} units</span> @ {item.unitCost.toFixed(2)} ETB
                      </div>
                    </div>
                    <div className="font-mono font-bold text-[#2d2d2d]">{item.totalCost.toFixed(2)} ETB</div>
                  </div>
                ))}
                <div className="p-3 bg-[#f5f5f0] font-bold text-xs flex justify-between">
                  <span>Total Cost:</span>
                  <span className="font-mono text-[#5a5a40]">{reviewingPurchase.totalCost.toFixed(2)} ETB</span>
                </div>
              </div>
            </div>

            {reviewingPurchase.status === 'PENDING' ? (
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => handleRejectPurchase(reviewingPurchase.id, reviewingPurchase.status)}
                  disabled={submitting}
                  className="flex-1 bg-red-100 hover:bg-red-200 text-red-900 border border-red-200 py-2.5 rounded-xl text-xs font-bold transition"
                >
                  Reject
                </button>
                <button
                  onClick={() => handleApprovePurchase(reviewingPurchase.id)}
                  disabled={submitting}
                  className="flex-1 bg-emerald-800 hover:bg-emerald-900 text-white py-2.5 rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submitting ? 'Approving...' : 'Approve & Release Stock ✓'}
                </button>
              </div>
            ) : reviewingPurchase.status === 'APPROVED' ? (
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => handleRejectPurchase(reviewingPurchase.id, reviewingPurchase.status)}
                  disabled={submitting}
                  className="flex-1 bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 py-2.5 rounded-xl text-xs font-bold transition"
                >
                  Reject & Reverse Stock
                </button>
                <button
                  onClick={() => setReviewingPurchase(null)}
                  className="flex-1 bg-[#2d2d25] text-white py-2.5 rounded-xl text-xs font-bold"
                >
                  Close
                </button>
              </div>
            ) : (
              <button
                onClick={() => setReviewingPurchase(null)}
                className="w-full bg-[#2d2d25] text-white py-2.5 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            )}
          </div>
        </BottomSheet>
      )}

      {/* Manage Suppliers Drawer */}
      <BottomSheet
        isOpen={isManageSuppliersOpen}
        onClose={() => setIsManageSuppliersOpen(false)}
        title="Manage Registered Suppliers"
      >
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-stone-600">Suppliers provide products for inventory purchase orders.</p>
            <button
              onClick={() => {
                setEditingSupplier(null);
                setNewSupName('');
                setNewSupContact('');
                setNewSupPhone('');
                setNewSupEmail('');
                setIsAddSupplierOpen(true);
              }}
              className="px-3 py-1.5 bg-amber-800 text-white text-xs font-bold rounded-lg flex items-center gap-1 shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" /> New Supplier
            </button>
          </div>

          <div className="divide-y divide-stone-200 max-h-80 overflow-y-auto">
            {suppliers.map(s => (
              <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-stone-800">{s.name}</div>
                  <div className="text-[11px] text-stone-500">
                    Contact: {s.contactPerson || 'N/A'} • Phone: {s.phone || 'N/A'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingSupplier(s);
                      setNewSupName(s.name);
                      setNewSupContact(s.contactPerson || '');
                      setNewSupPhone(s.phone || '');
                      setNewSupEmail(s.email || '');
                      setIsAddSupplierOpen(true);
                    }}
                    className="px-2 py-1 text-stone-700 bg-stone-100 hover:bg-stone-200 font-semibold rounded-md text-[11px]"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteSupplier(s)}
                    className="px-2 py-1 text-red-700 bg-red-50 hover:bg-red-100 font-semibold rounded-md text-[11px]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </BottomSheet>

      {/* Supplier Form Drawer (Add / Edit) */}
      <BottomSheet
        isOpen={isAddSupplierOpen}
        onClose={() => {
          setIsAddSupplierOpen(false);
          setEditingSupplier(null);
        }}
        title={editingSupplier ? `Edit Supplier: ${editingSupplier.name}` : 'Register New Supplier'}
      >
        <form onSubmit={handleSaveSupplier} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Supplier / Business Name</label>
            <input
              type="text"
              required
              value={newSupName}
              onChange={e => setNewSupName(e.target.value)}
              placeholder="e.g. Aksum Artisan Guild"
              className="w-full text-xs p-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Contact Person</label>
              <input
                type="text"
                value={newSupContact}
                onChange={e => setNewSupContact(e.target.value)}
                placeholder="e.g. Ato Girma"
                className="w-full text-xs p-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={newSupPhone}
                onChange={e => setNewSupPhone(e.target.value)}
                placeholder="e.g. +251 911 234 567"
                className="w-full text-xs p-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Email Address (Optional)</label>
            <input
              type="email"
              value={newSupEmail}
              onChange={e => setNewSupEmail(e.target.value)}
              placeholder="supplier@example.com"
              className="w-full text-xs p-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddSupplierOpen(false);
                setEditingSupplier(null);
              }}
              className="px-4 py-2 border border-stone-300 text-stone-700 text-xs font-semibold rounded-xl hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingSupplier}
              className="px-5 py-2 bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-50"
            >
              {creatingSupplier ? 'Saving...' : editingSupplier ? 'Update Supplier ✓' : 'Register Supplier ✓'}
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};
