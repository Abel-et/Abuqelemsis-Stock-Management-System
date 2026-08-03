import React, { useEffect, useState } from 'react';
import { User, ShopSettings } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { BottomSheet } from '../ui/BottomSheet';
import {
  Settings,
  Users,
  Plus,
  UserCheck,
  UserX,
  Store,
  Receipt,
  Save,
  CheckCircle2,
  X,
  Shield,
  Key,
  Edit2,
  AlertTriangle,
  Database,
  Download,
  RefreshCw,
  Trash2,
  Lock,
  Check
} from 'lucide-react';

export const SettingsAndUsers: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'SETTINGS' | 'USERS' | 'RESET'>('SETTINGS');
  const [users, setUsers] = useState<User[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [newMethodInput, setNewMethodInput] = useState('');

  // User form (Create)
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'OWNER' | 'CASHIER'>('CASHIER');
  const [newPassword, setNewPassword] = useState('');

  // Edit / Password Reset Form
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<'OWNER' | 'CASHIER'>('CASHIER');
  const [editPassword, setEditPassword] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // System Administration & Reset Data State
  const [resetStats, setResetStats] = useState<{
    products: number;
    categories: number;
    sales: number;
    purchases: number;
    expenses: number;
    suppliers: number;
    inventoryMovements: number;
    auditLogs: number;
  } | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  // Multi-step Reset Form State
  const [backupStatus, setBackupStatus] = useState<'NONE' | 'DOWNLOADED' | 'SKIPPED'>('NONE');
  const [understandChecked, setUnderstandChecked] = useState(false);
  const [confirmPhraseInput, setConfirmPhraseInput] = useState('');
  const [ownerPasswordInput, setOwnerPasswordInput] = useState('');
  const [resetReasonInput, setResetReasonInput] = useState('Starting new business / clearing demo data');
  const [isFinalModalOpen, setIsFinalModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const fetchResetStats = async () => {
    setStatsLoading(true);
    try {
      const stats = await apiFetch<{
        products: number;
        categories: number;
        sales: number;
        purchases: number;
        expenses: number;
        suppliers: number;
        inventoryMovements: number;
        auditLogs: number;
      }>('/system/reset-stats');
      setResetStats(stats);
    } catch (err: any) {
      console.error('Failed to load reset stats:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleDownloadBackup = () => {
    try {
      const token = localStorage.getItem('token');
      const authHeader = token ? `?token=${encodeURIComponent(token)}` : '';
      window.open(`/api/system/download-backup${authHeader}`, '_blank');
      setBackupStatus('DOWNLOADED');
      setSuccessMessage('Database backup generated and downloaded successfully!');
    } catch (err: any) {
      setError('Failed to initiate backup download.');
    }
  };

  const handleExecuteSystemReset = async () => {
    if (confirmPhraseInput !== 'RESET MY ERP') {
      setError('Please type "RESET MY ERP" exactly in capital letters.');
      return;
    }
    if (!ownerPasswordInput) {
      setError('Owner account password is required for security verification.');
      return;
    }

    setResetting(true);
    setError(null);

    try {
      const res = await apiFetch<{ success: boolean; message: string }>('/system/reset-operational-data', {
        method: 'POST',
        body: JSON.stringify({
          confirmPhrase: confirmPhraseInput,
          password: ownerPasswordInput,
          reason: resetReasonInput,
          backupCreated: backupStatus === 'DOWNLOADED'
        })
      });

      setSuccessMessage(res.message || 'System reset completed successfully. Business data has been removed.');
      setIsFinalModalOpen(false);
      setConfirmPhraseInput('');
      setOwnerPasswordInput('');
      setUnderstandChecked(false);
      setBackupStatus('NONE');
      await fetchResetStats();
      await loadData();
    } catch (err: any) {
      setError(err.message || 'System reset failed. Please verify your password and try again.');
    } finally {
      setResetting(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [uList, sData] = await Promise.all([
        apiFetch<User[]>('/users'),
        apiFetch<ShopSettings>('/settings')
      ]);
      setUsers(uList);
      setSettings(sData);
    } catch (err: any) {
      setError(err.message || 'Failed to load settings data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    fetchResetStats();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    setSaving(true);
    setError(null);

    try {
      await apiFetch('/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      });
      setSuccessMessage('Shop settings updated successfully.');
    } catch (err: any) {
      setError(err.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername || !newName || !newPassword) {
      setError('All user fields are required.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify({
          username: newUsername,
          name: newName,
          email: newEmail,
          role: newRole,
          password: newPassword
        })
      });

      setSuccessMessage(`User "${newName}" created successfully.`);
      setIsUserModalOpen(false);
      setNewUsername('');
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to create user.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleUser = async (uId: string) => {
    try {
      await apiFetch(`/users/${uId}/toggle`, { method: 'PATCH' });
      setSuccessMessage('User status updated.');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to toggle user status.');
    }
  };

  const openEditUser = (user: User) => {
    setError(null);
    setEditingUser(user);
    setEditName(user.name);
    setEditUsername(user.username);
    setEditEmail(user.email || '');
    setEditRole(user.role as any);
    setEditPassword('');
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    if (!editUsername || !editName) {
      setError('Name and username are required.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await apiFetch(`/users/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editName,
          username: editUsername,
          email: editEmail,
          role: editRole,
          password: editPassword || undefined
        })
      });

      setSuccessMessage(`User "${editName}" updated successfully.${editPassword ? ' Password updated.' : ''}`);
      setEditingUser(null);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to update user details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-stone-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-800" />
            Store Settings & User Authorization
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Configure business store info, receipt messages, default currency, and cashier accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-stone-100 p-1 rounded-xl border border-stone-200">
          <button
            onClick={() => setActiveSubTab('SETTINGS')}
            className={`text-xs px-3.5 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 ${
              activeSubTab === 'SETTINGS' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Store className="w-3.5 h-3.5 text-amber-700" />
            Shop Settings
          </button>
          <button
            onClick={() => setActiveSubTab('USERS')}
            className={`text-xs px-3.5 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 ${
              activeSubTab === 'USERS' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-amber-700" />
            User Management ({users.length})
          </button>
          <button
            onClick={() => {
              setActiveSubTab('RESET');
              fetchResetStats();
            }}
            className={`text-xs px-3.5 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 ${
              activeSubTab === 'RESET' ? 'bg-red-800 text-white shadow-2xs' : 'text-red-700 hover:text-red-900'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
            Reset System Data
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-xl text-xs flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {successMessage}
          </span>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-xs text-stone-500">Loading settings...</div>
      ) : activeSubTab === 'SETTINGS' && settings ? (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-stone-200 p-6 space-y-6 shadow-2xs">
          <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider border-b border-stone-100 pb-3">
            Business Branding & Receipt Formatting
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Shop Name</label>
              <input
                type="text"
                required
                value={settings.shopName}
                onChange={e => setSettings({ ...settings, shopName: e.target.value })}
                className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Tagline / Subtitle</label>
              <input
                type="text"
                value={settings.tagline}
                onChange={e => setSettings({ ...settings, tagline: e.target.value })}
                className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={settings.phone}
                onChange={e => setSettings({ ...settings, phone: e.target.value })}
                className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Email Address</label>
              <input
                type="email"
                value={settings.email}
                onChange={e => setSettings({ ...settings, email: e.target.value })}
                className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">Store Address</label>
              <input
                type="text"
                value={settings.address}
                onChange={e => setSettings({ ...settings, address: e.target.value })}
                className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Currency Symbol</label>
              <input
                type="text"
                required
                value={settings.currencySymbol}
                onChange={e => setSettings({ ...settings, currencySymbol: e.target.value })}
                className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Default Low-Stock Threshold</label>
              <input
                type="number"
                required
                value={settings.defaultMinStock}
                onChange={e => setSettings({ ...settings, defaultMinStock: parseInt(e.target.value, 10) })}
                className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 font-mono"
              />
            </div>

            {/* PAYMENT METHODS MANAGEMENT */}
            <div className="sm:col-span-2 bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3">
              <div>
                <label className="block text-xs font-bold text-stone-900 uppercase tracking-wider">
                  Accepted Payment Methods (የክፍያ ዘዴዎች ማስተካከያ)
                </label>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Add or remove payment options available across the entire system (POS, Purchases, Operating Expenses).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(settings.paymentMethods || ['Cash', 'Bank Transfer', 'Telebirr', 'Card']).map((method, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-stone-300 rounded-lg text-xs font-semibold text-stone-800 shadow-2xs"
                  >
                    <span>{method}</span>
                    {settings.paymentMethods.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = settings.paymentMethods.filter((_, i) => i !== idx);
                          setSettings({ ...settings, paymentMethods: updated });
                        }}
                        className="text-stone-400 hover:text-red-600 transition p-0.5 rounded"
                        title="Remove payment method"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2 max-w-md pt-1">
                <input
                  type="text"
                  value={newMethodInput}
                  onChange={e => setNewMethodInput(e.target.value)}
                  placeholder="e.g. Telebirr, CBE Birr, Check, Awash Pay..."
                  className="text-xs p-2.5 border border-stone-300 rounded-lg flex-1 bg-white focus:ring-2 focus:ring-amber-500"
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const trimmed = newMethodInput.trim();
                      if (trimmed && !(settings.paymentMethods || []).includes(trimmed)) {
                        setSettings({
                          ...settings,
                          paymentMethods: [...(settings.paymentMethods || []), trimmed]
                        });
                        setNewMethodInput('');
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newMethodInput.trim();
                    if (trimmed && !(settings.paymentMethods || []).includes(trimmed)) {
                      setSettings({
                        ...settings,
                        paymentMethods: [...(settings.paymentMethods || []), trimmed]
                      });
                      setNewMethodInput('');
                    }
                  }}
                  className="bg-amber-800 hover:bg-amber-900 text-white text-xs px-3.5 py-2.5 rounded-lg font-bold flex items-center gap-1 transition shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Method
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">Receipt Header Text</label>
              <textarea
                rows={2}
                value={settings.receiptHeader}
                onChange={e => setSettings({ ...settings, receiptHeader: e.target.value })}
                className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              ></textarea>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">Receipt Footer Blessing / Message</label>
              <textarea
                rows={2}
                value={settings.receiptFooter}
                onChange={e => setSettings({ ...settings, receiptFooter: e.target.value })}
                className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              ></textarea>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-200 flex justify-end items-center">
            <button
              type="submit"
              disabled={saving}
              className="bg-amber-800 hover:bg-amber-900 text-white text-xs px-5 py-2.5 rounded-lg font-bold flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      ) : activeSubTab === 'RESET' ? (
        <div className="space-y-6">
          {/* WARNING CARD */}
          <div className="bg-red-900 text-white p-6 rounded-2xl shadow-md border border-red-950 space-y-3">
            <div className="flex items-center gap-3 text-red-200">
              <AlertTriangle className="w-8 h-8 text-amber-400 shrink-0" />
              <div>
                <h3 className="text-lg font-serif font-bold text-white tracking-wide">
                  ⚠️ WARNING: PERMANENT SYSTEM RESET
                </h3>
                <p className="text-xs text-red-200 mt-0.5">
                  This action will permanently delete business records. This operation cannot be undone.
                </p>
              </div>
            </div>
            <p className="text-xs text-red-100 bg-red-950/60 p-3 rounded-xl border border-red-800/80 leading-relaxed font-medium">
              Notice to System Owner: Performing a system reset clears all business data (sales, purchases, expenses, product items, suppliers, and audit logs) so you can start fresh or clean demo records. Owner accounts, staff logins, and shop configuration settings will be strictly preserved.
            </p>
          </div>

          {/* RECORD COUNTS INVENTORY */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                <Database className="w-4 h-4 text-amber-800" />
                Data Records Selected For Deletion
              </div>
              <button
                type="button"
                onClick={fetchResetStats}
                disabled={statsLoading}
                className="text-xs text-stone-600 hover:text-stone-900 flex items-center gap-1 font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${statsLoading ? 'animate-spin' : ''}`} />
                Refresh Counts
              </button>
            </div>

            {statsLoading ? (
              <div className="py-6 text-center text-xs text-stone-500">Calculating database records...</div>
            ) : resetStats ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-center">
                  <span className="block text-stone-500 text-[11px] font-semibold">Products Catalog</span>
                  <span className="text-lg font-mono font-bold text-stone-900">{resetStats.products.toLocaleString()}</span>
                </div>
                <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-center">
                  <span className="block text-stone-500 text-[11px] font-semibold">Categories</span>
                  <span className="text-lg font-mono font-bold text-stone-900">{resetStats.categories.toLocaleString()}</span>
                </div>
                <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-center">
                  <span className="block text-stone-500 text-[11px] font-semibold">Sales Transactions</span>
                  <span className="text-lg font-mono font-bold text-stone-900">{resetStats.sales.toLocaleString()}</span>
                </div>
                <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-center">
                  <span className="block text-stone-500 text-[11px] font-semibold">Purchase Orders</span>
                  <span className="text-lg font-mono font-bold text-stone-900">{resetStats.purchases.toLocaleString()}</span>
                </div>
                <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-center">
                  <span className="block text-stone-500 text-[11px] font-semibold">Operating Expenses</span>
                  <span className="text-lg font-mono font-bold text-stone-900">{resetStats.expenses.toLocaleString()}</span>
                </div>
                <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-center">
                  <span className="block text-stone-500 text-[11px] font-semibold">Suppliers</span>
                  <span className="text-lg font-mono font-bold text-stone-900">{resetStats.suppliers.toLocaleString()}</span>
                </div>
                <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-center">
                  <span className="block text-stone-500 text-[11px] font-semibold">Stock Movements</span>
                  <span className="text-lg font-mono font-bold text-stone-900">{resetStats.inventoryMovements.toLocaleString()}</span>
                </div>
                <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-center">
                  <span className="block text-stone-500 text-[11px] font-semibold">Audit Logs</span>
                  <span className="text-lg font-mono font-bold text-stone-900">{resetStats.auditLogs.toLocaleString()}</span>
                </div>
              </div>
            ) : null}
          </div>

          {/* DATABASE BACKUP PROMPT */}
          <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-6 space-y-4 shadow-2xs">
            <div className="flex items-center gap-2 text-amber-950 font-bold text-sm">
              <Download className="w-4 h-4 text-amber-800" />
              Step 1: Database Backup Safeguard
            </div>
            <p className="text-xs text-amber-900/90 leading-relaxed">
              Would you like to generate and download a complete JSON database backup first before proceeding with the reset?
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="px-4 py-2 bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 transition"
              >
                <Download className="w-3.5 h-3.5" />
                Download Complete Backup
              </button>
              <button
                type="button"
                onClick={() => setBackupStatus('SKIPPED')}
                className={`px-4 py-2 text-xs font-semibold rounded-xl border transition ${
                  backupStatus === 'SKIPPED'
                    ? 'bg-stone-200 border-stone-300 text-stone-900'
                    : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-50'
                }`}
              >
                Skip Backup
              </button>
            </div>

            {backupStatus === 'DOWNLOADED' && (
              <div className="text-xs font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-300 p-2.5 rounded-xl flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-700" />
                Backup created and downloaded! You may proceed with the multi-step confirmation.
              </div>
            )}
          </div>

          {/* MULTI-STEP CONFIRMATION FORM */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-2xs">
            <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider border-b border-stone-100 pb-3 flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-800" />
              Step 2: Multi-Step Security Authorization
            </h4>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-3.5 rounded-xl text-xs flex items-center gap-2 font-medium">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                {error}
              </div>
            )}

            <div className="space-y-4">
              {/* Checkbox */}
              <label className="flex items-start gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={understandChecked}
                  onChange={e => setUnderstandChecked(e.target.checked)}
                  className="mt-0.5 rounded text-amber-800 focus:ring-amber-500 w-4 h-4"
                />
                <span className="text-xs text-stone-800 font-semibold select-none">
                  I understand this action is permanent and all business records will be deleted from the system.
                </span>
              </label>

              {/* Exact Phrase Match */}
              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  Type exactly <span className="text-red-700 font-mono font-extrabold bg-red-50 px-1.5 py-0.5 rounded border border-red-200">RESET MY ERP</span> to unlock:
                </label>
                <input
                  type="text"
                  value={confirmPhraseInput}
                  onChange={e => setConfirmPhraseInput(e.target.value)}
                  placeholder="RESET MY ERP"
                  className="w-full text-xs p-2.5 border border-stone-300 rounded-xl font-mono font-bold uppercase focus:ring-2 focus:ring-red-500 bg-stone-50/50"
                />
              </div>

              {/* Owner Password Input */}
              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  Re-enter Owner Account Password:
                </label>
                <input
                  type="password"
                  value={ownerPasswordInput}
                  onChange={e => setOwnerPasswordInput(e.target.value)}
                  placeholder="Enter your owner password"
                  className="w-full text-xs p-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500 font-medium"
                />
              </div>

              {/* Reason */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Reason for System Reset (Logged in Audit History):
                </label>
                <input
                  type="text"
                  value={resetReasonInput}
                  onChange={e => setResetReasonInput(e.target.value)}
                  placeholder="e.g. Clearing demo data for production start"
                  className="w-full text-xs p-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-stone-200 flex items-center justify-end">
              <button
                type="button"
                disabled={!understandChecked || confirmPhraseInput !== 'RESET MY ERP' || !ownerPasswordInput}
                onClick={() => setIsFinalModalOpen(true)}
                className="px-6 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-40 transition flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Proceed to Final Reset Confirmation
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Users Management SubTab */
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => {
                setError(null);
                setIsUserModalOpen(true);
              }}
              className="bg-amber-800 hover:bg-amber-900 text-white text-xs px-4 py-2.5 rounded-lg font-semibold flex items-center gap-2 shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Create New User Account
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 font-medium text-stone-800">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-stone-50/60 transition">
                    <td className="py-3 px-4 font-bold text-stone-900">{u.name}</td>
                    <td className="py-3 px-4 font-mono text-stone-600">{u.username}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          u.role === 'OWNER' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {u.active ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditUser(u)}
                          className="text-xs px-2.5 py-1 rounded-lg font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 transition flex items-center gap-1"
                        >
                          <Edit2 className="w-3 h-3 text-amber-800" />
                          Edit / Password
                        </button>
                        <button
                          onClick={() => handleToggleUser(u.id)}
                          className={`text-xs px-3 py-1 rounded-lg font-semibold transition ${
                            u.active ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {u.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create User Drawer */}
      <BottomSheet
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        title="Create New User Account"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs">{error}</div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              placeholder="e.g. Samuel Kassa"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Username</label>
            <input
              type="text"
              required
              value={newUsername}
              onChange={e => setNewUsername(e.target.value)}
              className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              placeholder="e.g. samuel"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Email Address (for password recovery)</label>
            <input
              type="email"
              value={newEmail}
              onChange={e => setNewEmail(e.target.value)}
              className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              placeholder="e.g. samuel@finotelyas.com"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Role</label>
            <select
              value={newRole}
              onChange={e => setNewRole(e.target.value as any)}
              className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white font-semibold"
            >
              <option value="CASHIER">CASHIER (Restricted POS Access)</option>
              <option value="OWNER">OWNER / ADMIN (Full Access)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              placeholder="Enter password"
            />
          </div>

          <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsUserModalOpen(false)}
              className="px-4 py-2 border border-stone-300 text-stone-700 text-xs font-semibold rounded-lg hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* Edit User / Password Drawer */}
      <BottomSheet
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={`Edit User & Reset Password (${editingUser?.username})`}
      >
        <form onSubmit={handleUpdateUser} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs">{error}</div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={editName}
              onChange={e => setEditName(e.target.value)}
              className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              placeholder="e.g. Mathios Elias"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Username</label>
            <input
              type="text"
              required
              value={editUsername}
              onChange={e => setEditUsername(e.target.value)}
              className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Email Address (for password recovery)</label>
            <input
              type="email"
              value={editEmail}
              onChange={e => setEditEmail(e.target.value)}
              className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              placeholder="e.g. owner@finotelyas.com"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Role</label>
            <select
              value={editRole}
              onChange={e => setEditRole(e.target.value as any)}
              className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white font-semibold"
            >
              <option value="CASHIER">CASHIER (Restricted POS Access)</option>
              <option value="OWNER">OWNER / ADMIN (Full Access)</option>
            </select>
          </div>

          <div className="bg-amber-50/60 p-3 rounded-xl border border-amber-200/60 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <Key className="w-3.5 h-3.5 text-amber-800" />
              Set / Change User Password
            </div>
            <p className="text-[11px] text-amber-800/80 leading-relaxed">
              Enter a new password below to give or reset the cashier/user password. Leave blank if you do not wish to change the password.
            </p>
            <input
              type="password"
              value={editPassword}
              onChange={e => setEditPassword(e.target.value)}
              className="w-full text-xs p-2.5 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
              placeholder="New password (or leave empty to keep current)"
            />
          </div>

          <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="px-4 py-2 border border-stone-300 text-stone-700 text-xs font-semibold rounded-lg hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save User Changes'}
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* FINAL SYSTEM RESET CONFIRMATION MODAL */}
      <BottomSheet
        isOpen={isFinalModalOpen}
        onClose={() => setIsFinalModalOpen(false)}
        title="⚠️ FINAL CONFIRMATION: RESET SYSTEM DATA"
      >
        <div className="space-y-4">
          <div className="bg-red-50 p-4 rounded-xl border border-red-200 text-xs text-red-950 space-y-2">
            <p className="font-bold text-sm text-red-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
              This will permanently delete all business records!
            </p>
            <p>
              You are about to execute a complete data reset. All sales transactions, purchase history, products catalog, categories, suppliers, expenses, and logs will be permanently deleted from the database.
            </p>
            <p className="font-extrabold text-red-800 pt-1">
              This action CANNOT be undone.
            </p>
          </div>

          <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsFinalModalOpen(false)}
              className="px-4 py-2 border border-stone-300 text-stone-700 text-xs font-semibold rounded-xl hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={resetting}
              onClick={handleExecuteSystemReset}
              className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs font-extrabold rounded-xl shadow-xs disabled:opacity-50 flex items-center gap-2"
            >
              {resetting ? 'Resetting System...' : 'Yes, Permanently Reset System Data ✗'}
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
