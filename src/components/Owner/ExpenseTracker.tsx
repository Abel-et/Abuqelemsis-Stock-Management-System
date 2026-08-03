import React, { useEffect, useState } from 'react';
import { Expense, ExpenseCategory, ShopSettings } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { useToast } from '../ui/Toast';
import { BottomSheet } from '../ui/BottomSheet';
import {
  Receipt,
  Plus,
  DollarSign,
  Calendar,
  CreditCard,
  FileText,
  X,
  CheckCircle2
} from 'lucide-react';

export const ExpenseTracker: React.FC = () => {
  const { showToast } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // BottomSheet Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [description, setDescription] = useState('');

  // Expense Category Creation/Editing Drawer
  const [isAddCatOpen, setIsAddCatOpen] = useState(false);
  const [isManageCatsOpen, setIsManageCatsOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);

  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [exps, cats, sData] = await Promise.all([
        apiFetch<Expense[]>('/expenses'),
        apiFetch<ExpenseCategory[]>('/expense-categories'),
        apiFetch<ShopSettings>('/settings')
      ]);
      setExpenses(exps);
      setCategories(cats);
      setSettings(sData);
      if (cats.length > 0 && !categoryId) setCategoryId(cats[0].id);
    } catch (err: any) {
      showToast(err.message || 'Failed to load expense records', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    setCreatingCat(true);
    try {
      if (editingCategory) {
        const updated = await apiFetch<ExpenseCategory>(`/expense-categories/${editingCategory.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: newCatName.trim(),
            description: newCatDesc.trim()
          })
        });
        showToast(`Category "${updated.name}" updated ✓`, 'success');
        setCategories(prev => prev.map(c => c.id === updated.id ? updated : c));
      } else {
        const created = await apiFetch<ExpenseCategory>('/expense-categories', {
          method: 'POST',
          body: JSON.stringify({
            name: newCatName.trim(),
            description: newCatDesc.trim()
          })
        });
        showToast(`Expense category "${created.name}" created!`, 'success');
        setCategories(prev => [...prev, created]);
        setCategoryId(created.id);
      }
      setIsAddCatOpen(false);
      setEditingCategory(null);
      setNewCatName('');
      setNewCatDesc('');
    } catch (err: any) {
      showToast(err.message || 'Failed to save expense category.', 'error');
    } finally {
      setCreatingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: ExpenseCategory) => {
    if (!confirm(`Are you sure you want to delete category "${cat.name}"?`)) return;

    try {
      await apiFetch(`/expense-categories/${cat.id}`, { method: 'DELETE' });
      showToast(`Category "${cat.name}" deleted`, 'info');
      setCategories(prev => prev.filter(c => c.id !== cat.id));
      if (categoryId === cat.id) {
        setCategoryId(categories.find(c => c.id !== cat.id)?.id || '');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to delete category', 'error');
    }
  };

  const handleRecordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId || !amount || !description) {
      showToast('Please fill in category, amount, and description', 'error');
      return;
    }

    setSaving(true);

    try {
      await apiFetch('/expenses', {
        method: 'POST',
        body: JSON.stringify({
          categoryId,
          amount: parseFloat(amount),
          expenseDate,
          paymentMethod,
          description
        })
      });

      showToast('Operating expense saved ✓', 'success');
      setIsModalOpen(false);
      setAmount('');
      setDescription('');
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Failed to record expense', 'error');
    } finally {
      setSaving(false);
    }
  };

  const totalExpenseSum = expenses.reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="space-y-5 pb-20 md:pb-12">
      {/* Top Banner */}
      <div className="bg-[#fcfcfb] p-5 rounded-3xl border border-[#e2e2d8] shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#2d2d2d] flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#5a5a40]" />
            Operating Expense Tracker
          </h2>
          <p className="text-xs text-[#7a7a6a] mt-0.5">
            Record shop overheads (Rent, Utilities, Transport, Packaging, Salary). <span className="font-bold text-[#2d2d2d]">Rule:</span> Kept strictly separate from inventory cost.
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setIsManageCatsOpen(true)}
            className="w-1/2 sm:w-auto bg-[#f5f5f0] hover:bg-[#e8e8df] text-[#2d2d2d] text-xs px-3 py-2.5 rounded-xl font-bold border border-[#e2e2d8] flex items-center justify-center gap-1.5 transition"
          >
            Manage Categories
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="w-1/2 sm:w-auto bg-[#5a5a40] hover:bg-[#4a4a33] text-white text-xs px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-xs transition"
          >
            <Plus className="w-4 h-4 text-amber-300" />
            Record New Expense
          </button>
        </div>
      </div>

      {/* Summary KPI Card */}
      <div className="bg-[#fcfcfb] p-4 rounded-2xl border border-[#e2e2d8] shadow-2xs max-w-sm">
        <div className="text-[11px] font-bold text-[#5a5a40] uppercase tracking-wide">Total Operating Expenses</div>
        <div className="text-2xl font-bold font-mono text-[#2d2d2d] mt-1">{totalExpenseSum.toFixed(2)} ETB</div>
        <p className="text-[10px] text-[#7a7a6a] mt-0.5">{expenses.length} recorded entries</p>
      </div>

      {/* Expense Entries Card List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="p-8 text-center text-[#7a7a6a] text-xs">Loading expense records...</div>
        ) : expenses.length === 0 ? (
          <div className="p-12 text-center bg-[#fcfcfb] rounded-3xl border border-[#e2e2d8] text-[#a3a395] space-y-2">
            <Receipt className="w-8 h-8 text-[#a3a395] mx-auto" />
            <p className="text-sm font-bold text-[#2d2d2d]">No operating expenses recorded yet.</p>
          </div>
        ) : (
          expenses.map(e => (
            <div
              key={e.id}
              className="bg-[#fcfcfb] rounded-2xl border border-[#e2e2d8] p-3.5 shadow-2xs flex items-center justify-between text-xs hover:border-[#5a5a40] transition"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#2d2d2d]">{e.expenseNumber}</span>
                  <span className="bg-[#f5f5f0] text-[#5a5a40] text-[10px] font-bold px-2 py-0.5 rounded-md">
                    {e.categoryName || 'General Expense'}
                  </span>
                </div>
                <div className="font-bold text-[#2d2d2d]">{e.description}</div>
                <div className="text-[10px] text-[#7a7a6a]">
                  Date: {e.expenseDate} • Payment: {e.paymentMethod}
                </div>
              </div>

              <div className="text-right">
                <div className="font-mono font-bold text-red-800 text-sm">-{e.amount.toFixed(2)} ETB</div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* RECORD EXPENSE BOTTOM SHEET */}
      <BottomSheet isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Operating Expense">
        <form onSubmit={handleRecordExpense} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-[#5a5a40] uppercase">Expense Category</label>
              <button
                type="button"
                onClick={() => setIsAddCatOpen(true)}
                className="text-[11px] font-bold text-amber-800 hover:underline flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Add Category
              </button>
            </div>
            <select
              value={categoryId}
              onChange={e => setCategoryId(e.target.value)}
              className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
            >
              {categories.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Amount (ETB)</label>
            <input
              type="number"
              step="0.01"
              required
              value={amount}
              onChange={e => setAmount(e.target.value)}
              className="w-full text-lg font-mono font-bold p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Expense Date</label>
            <input
              type="date"
              required
              value={expenseDate}
              onChange={e => setExpenseDate(e.target.value)}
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
              {(settings?.paymentMethods || ['Cash', 'Bank Transfer', 'Telebirr', 'Card']).map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5a5a40] uppercase mb-1">Description / Memo</label>
            <input
              type="text"
              required
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl bg-[#f5f5f0]"
              placeholder="e.g. Monthly electricity bill or carrying bags"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#e2e2d8]">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 border border-[#e2e2d8] text-xs font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#5a5a40] text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Expense ✓'}
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* Manage Expense Categories Drawer */}
      <BottomSheet
        isOpen={isManageCatsOpen}
        onClose={() => setIsManageCatsOpen(false)}
        title="Manage Expense Categories"
      >
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-stone-600">Categories organize operating expenses in financial reports.</p>
            <button
              onClick={() => {
                setEditingCategory(null);
                setNewCatName('');
                setNewCatDesc('');
                setIsAddCatOpen(true);
              }}
              className="px-3 py-1.5 bg-amber-800 text-white text-xs font-bold rounded-lg flex items-center gap-1 shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" /> New Category
            </button>
          </div>

          <div className="divide-y divide-stone-200 max-h-80 overflow-y-auto">
            {categories.map(c => (
              <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-stone-800">{c.name}</div>
                  {c.description && <div className="text-[11px] text-stone-500">{c.description}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingCategory(c);
                      setNewCatName(c.name);
                      setNewCatDesc(c.description || '');
                      setIsAddCatOpen(true);
                    }}
                    className="px-2 py-1 text-stone-700 bg-stone-100 hover:bg-stone-200 font-semibold rounded-md text-[11px]"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteCategory(c)}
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

      {/* Expense Category Form Sheet (Add / Edit) */}
      <BottomSheet
        isOpen={isAddCatOpen}
        onClose={() => {
          setIsAddCatOpen(false);
          setEditingCategory(null);
        }}
        title={editingCategory ? `Edit Category: ${editingCategory.name}` : 'Create Expense Category'}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Category Name</label>
            <input
              type="text"
              required
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              placeholder="e.g. Shop Cleaning & Maintenance"
              className="w-full text-xs p-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Description (Optional)</label>
            <textarea
              rows={3}
              value={newCatDesc}
              onChange={e => setNewCatDesc(e.target.value)}
              placeholder="Brief summary of expenses under this category..."
              className="w-full text-xs p-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500"
            ></textarea>
          </div>

          <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddCatOpen(false);
                setEditingCategory(null);
              }}
              className="px-4 py-2 border border-stone-300 text-stone-700 text-xs font-semibold rounded-xl hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingCat}
              className="px-5 py-2 bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-50"
            >
              {creatingCat ? 'Saving...' : editingCategory ? 'Update Category ✓' : 'Create Category ✓'}
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};
