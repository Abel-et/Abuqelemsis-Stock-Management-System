import React, { useEffect, useState } from 'react';
import { DashboardMetrics, ShopSettings } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { formatCurrency } from '../../lib/formatters';
import { useToast } from '../ui/Toast';
import { useLanguage } from '../../context/LanguageContext';
import { AbuqelemsisLogo } from '../AbuqelemsisLogo';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Receipt,
  AlertTriangle,
  PackageX,
  ArrowRight,
  Clock,
  Sparkles,
  Plus,
  ChevronRight
} from 'lucide-react';
import { BottomSheet } from '../ui/BottomSheet';

interface DashboardViewProps {
  onNavigate: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { showToast } = useToast();
  const { language, t } = useLanguage();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quick Action Sheet / Modals
  const [isQuickExpenseOpen, setIsQuickExpenseOpen] = useState(false);
  const [expenseData, setExpenseData] = useState({
    category: 'Rent & Utilities',
    amount: '',
    paymentMethod: 'Cash',
    description: ''
  });
  const [savingExpense, setSavingExpense] = useState(false);

  const loadDashboard = async () => {
    try {
      const [data, sData] = await Promise.all([
        apiFetch<DashboardMetrics>('/reports/dashboard'),
        apiFetch<ShopSettings>('/settings')
      ]);
      setMetrics(data);
      setSettings(sData);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleSaveQuickExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseData.amount || parseFloat(expenseData.amount) <= 0) return;

    setSavingExpense(true);
    try {
      await apiFetch('/expenses', {
        method: 'POST',
        body: JSON.stringify({
          category: expenseData.category,
          amount: parseFloat(expenseData.amount),
          paymentMethod: expenseData.paymentMethod,
          expenseDate: new Date().toISOString().split('T')[0],
          description: expenseData.description || `${expenseData.category} payment`
        })
      });

      showToast(language === 'am' ? 'ወጪው በተሳካ ሁኔታ ተመዝግቧል ✓' : 'Expense recorded successfully ✓', 'success');
      setIsQuickExpenseOpen(false);
      setExpenseData({ category: 'Rent & Utilities', amount: '', paymentMethod: 'Cash', description: '' });
      await loadDashboard();
    } catch (err: any) {
      showToast(err.message || 'Failed to record expense', 'error');
    } finally {
      setSavingExpense(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-[#7a7a6a]">
        <div className="inline-block animate-spin w-7 h-7 border-3 border-[#5d1123] border-t-transparent rounded-full mb-2"></div>
        <p className="text-xs font-semibold">{t('ui.loading')}</p>
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 text-red-800 rounded-2xl my-4 text-xs font-medium">
        {error || 'Unable to load dashboard data'}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 md:pb-12">
      {/* Abuqelemsis Featured Brand Hero Section */}
      <AbuqelemsisLogo variant="hero" onExploreClick={() => onNavigate('pos')} />

      {/* Greeting & Quick Action Header */}
      <div className="bg-[#fcfcfb] p-4 sm:p-5 rounded-3xl border border-[#e2e2d8] shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#2d2d2d] flex items-center gap-2">
            <span>{language === 'am' ? 'እንኳን ደህና መጡ፣ አባ / ባለቤት' : 'Welcome, Store Owner'}</span> 👋
          </h2>
          <p className="text-xs text-[#7a7a6a] mt-0.5 font-medium">
            {t('app.fullname')} • {language === 'am' ? 'የንግድ እንቅስቃሴዎች አጠቃላይ መረጃ' : 'Business Overview'}
          </p>
        </div>

        {/* Quick Mobile Actions */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setIsQuickExpenseOpen(true)}
            className="flex-1 sm:flex-none bg-[#fcf7f4] hover:bg-[#f8ede8] text-[#5d1123] border border-[#ebd8d0] text-xs px-3.5 py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4 text-[#5d1123]" />
            {language === 'am' ? '+ ወጪ መዝግብ' : '+ Expense'}
          </button>
          <button
            onClick={() => onNavigate('pos')}
            className="flex-1 sm:flex-none bg-[#5d1123] hover:bg-[#4a0d1b] text-white text-xs px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-xs transition"
          >
            <ShoppingBag className="w-4 h-4 text-amber-300" />
            {t('nav.pos')}
          </button>
        </div>
      </div>

      {/* TODAY'S OVERVIEW CARDS */}
      <div>
        <h3 className="text-xs font-bold text-[#5d1123] uppercase tracking-wider mb-2.5 px-1">
          {language === 'am' ? 'የዛሬው የንግድ አፈፃፀም' : "Today's Overview"}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Sales */}
          <div className="bg-[#fcfcfb] p-4 rounded-2xl border border-[#e2e2d8] shadow-2xs">
            <div className="flex items-center justify-between text-[#5d1123] mb-1.5">
              <span className="text-[11px] font-bold uppercase">{language === 'am' ? 'የዛሬ ሽያጭ' : "Today's Sales"}</span>
              <div className="p-1.5 bg-[#fcf7f4] rounded-lg text-[#5d1123]">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-mono font-bold text-[#2d2d2d]">
              {formatCurrency(metrics.todaySales)}
            </div>
            <p className="text-[10px] text-[#7a7a6a] mt-0.5">
              {metrics.todayProductsSold} {language === 'am' ? 'የተሸጡ ዕቃዎች' : 'products sold'}
            </p>
          </div>

          {/* Gross Profit */}
          <div className="bg-[#fcfcfb] p-4 rounded-2xl border border-[#e2e2d8] shadow-2xs">
            <div className="flex items-center justify-between text-[#5d1123] mb-1.5">
              <span className="text-[11px] font-bold uppercase">{t('rep.grossProfit')}</span>
              <div className="p-1.5 bg-[#fcf7f4] rounded-lg text-[#5d1123]">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-mono font-bold text-emerald-800">
              {formatCurrency(metrics.todayGrossProfit)}
            </div>
            <p className="text-[10px] text-[#7a7a6a] mt-0.5">
              {language === 'am' ? 'ከዕቃ ግዢ ወጪ በኋላ ያለው' : 'Sales minus COGS'}
            </p>
          </div>

          {/* Expenses */}
          <div className="bg-[#fcfcfb] p-4 rounded-2xl border border-[#e2e2d8] shadow-2xs">
            <div className="flex items-center justify-between text-[#5d1123] mb-1.5">
              <span className="text-[11px] font-bold uppercase">{t('exp.title')}</span>
              <div className="p-1.5 bg-[#fcf7f4] rounded-lg text-[#5d1123]">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-mono font-bold text-[#2d2d2d]">
              {formatCurrency(metrics.todayExpenses)}
            </div>
            <p className="text-[10px] text-[#7a7a6a] mt-0.5">
              {language === 'am' ? 'የዛሬ የሱቅ ወጪዎች' : 'Store overheads today'}
            </p>
          </div>

          {/* Net Profit */}
          <div className="bg-[#5d1123] text-white p-4 rounded-2xl border border-[#7d1830] shadow-md">
            <div className="flex items-center justify-between text-amber-300 mb-1.5">
              <span className="text-[11px] font-bold uppercase text-amber-200/90">{t('rep.netProfit')}</span>
              <Sparkles className="w-4 h-4 text-amber-300" />
            </div>
            <div className="text-xl font-mono font-bold text-white">
              {formatCurrency(metrics.todayNetProfit)}
            </div>
            <p className="text-[10px] text-amber-100/80 mt-0.5">
              {language === 'am' ? 'የተጣራ የተገኘ ጥሬ ገንዘብ' : 'Net cash earned today'}
            </p>
          </div>
        </div>
      </div>

      {/* ATTENTION REQUIRED SECTION */}
      <div>
        <h3 className="text-xs font-bold text-[#5d1123] uppercase tracking-wider mb-2.5 px-1">
          {language === 'am' ? 'ትኩረት የሚሹ ጉዳዮች' : 'Attention Required'}
        </h3>

        {metrics.pendingPurchasesCount === 0 && metrics.lowStockCount === 0 && metrics.outOfStockCount === 0 ? (
          <div className="bg-[#fcfcfb] p-4 rounded-2xl border border-[#e2e2d8] text-xs text-[#5d1123] flex items-center gap-2 font-medium">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            {language === 'am'
              ? 'ሁሉም ነገር በተሰመረለት መስመር እየሄደ ነው! ምንም የሚጠበቅ የግዢ ማረጋገጫ ወይም ያለቀ ስቶክ የለም።'
              : 'Everything is running smoothly! No pending approvals or stock emergencies.'}
          </div>
        ) : (
          <div className="space-y-2">
            {/* Pending Purchases Alert */}
            {metrics.pendingPurchasesCount > 0 && (
              <div className="bg-[#fcfcfb] border border-amber-300/80 p-3.5 rounded-2xl flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold flex-shrink-0">
                    <Clock className="w-4 h-4 text-amber-800" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#2d2d2d]">
                      {metrics.pendingPurchasesCount} {language === 'am' ? 'ማረጋገጫ የሚጠብቁ የግዢ ትዕዛዞች' : 'Pending Purchase Approval(s)'}
                    </h4>
                    <p className="text-[11px] text-[#7a7a6a]">
                      {language === 'am' ? 'ዕቃዎቹ ወደ POS ለመልቀቅ የባለቤቱን ማረጋገጫ ይፈልጋሉ።' : 'Waiting for owner approval to release stock to POS.'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('purchases')}
                  className="text-xs font-bold text-[#5d1123] bg-[#fcf7f4] hover:bg-[#f8ede8] border border-[#ebd8d0] px-3 py-1.5 rounded-xl transition flex items-center gap-1"
                >
                  {t('pur.review')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Out of Stock Alert */}
            {metrics.outOfStockCount > 0 && (
              <div className="bg-red-50/70 border border-red-200 p-3.5 rounded-2xl flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-100 text-red-800 flex items-center justify-center font-bold flex-shrink-0">
                    <PackageX className="w-4 h-4 text-red-700" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-red-950">
                      {metrics.outOfStockCount} {language === 'am' ? 'ያለቁ ዕቃዎች (ስቶክ 0 ነው)' : 'Product(s) Out of Stock'}
                    </h4>
                    <p className="text-[11px] text-red-800">
                      {language === 'am' ? 'በካሼር POS ላይ ሊሸጡ አይችሉም።' : 'Stock is 0. Cannot be sold at POS.'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('products')}
                  className="text-xs font-bold text-red-900 bg-red-100 hover:bg-red-200 px-3 py-1.5 rounded-xl transition flex items-center gap-1"
                >
                  {language === 'am' ? 'ዕቃ ጨምር' : 'Restock'} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Low Stock Alert */}
            {metrics.lowStockCount > 0 && (
              <div className="bg-[#fcfcfb] border border-amber-300/80 p-3.5 rounded-2xl flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold flex-shrink-0">
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#2d2d2d]">
                      {metrics.lowStockCount} {language === 'am' ? 'አነስተኛ ክምችት ላይ ያሉ ዕቃዎች' : 'Product(s) Running Low'}
                    </h4>
                    <p className="text-[11px] text-[#7a7a6a]">
                      {language === 'am' ? 'ከዝቅተኛው የማንቂያ ገደብ በታች ደርሰዋል።' : 'At or below minimum inventory threshold.'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('products')}
                  className="text-xs font-bold text-[#2d2d2d] bg-[#f5f5f0] hover:bg-[#e8e8df] border border-[#e2e2d8] px-3 py-1.5 rounded-xl transition flex items-center gap-1"
                >
                  {language === 'am' ? 'ተመልከት' : 'View'} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* RECENT ACTIVITY & TOP PRODUCTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Completed Sales Activity */}
        <div className="bg-[#fcfcfb] rounded-3xl border border-[#e2e2d8] shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-[#e2e2d8] bg-[#fcf7f4] flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#5d1123] uppercase tracking-wider flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#5d1123]" />
              {language === 'am' ? 'በቅርብ የተጠናቀቁ ሽያጮች' : 'Recent Completed Sales'}
            </h3>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs text-[#5d1123] font-bold hover:underline flex items-center gap-1"
            >
              {language === 'am' ? 'ሁሉም ሽያጮች' : 'All Sales'} <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="divide-y divide-[#e2e2d8]">
            {metrics.recentSales.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#a3a395]">
                {language === 'am' ? 'ዛሬ የተመዘገበ ሽያጭ የለም።' : 'No completed sales recorded today yet.'}
              </div>
            ) : (
              metrics.recentSales.map(sale => (
                <div key={sale.id} className="p-3.5 flex items-center justify-between hover:bg-[#fcf7f4] transition">
                  <div>
                    <div className="text-xs font-bold text-[#2d2d2d] flex items-center gap-2">
                      {sale.saleNumber}
                      <span className="text-[10px] bg-[#f5f5f0] text-[#5d1123] border border-[#e2e2d8] px-2 py-0.5 rounded-md font-mono font-bold">
                        {sale.paymentMethod}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#7a7a6a] mt-0.5">
                      {t('pos.cashier')} {sale.cashierName} • {new Date(sale.saleDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-[#5d1123]">{formatCurrency(sale.totalAmount)}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="bg-[#fcfcfb] rounded-3xl border border-[#e2e2d8] shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-[#e2e2d8] bg-[#fcf7f4] flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#5d1123] uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#5d1123]" />
              {language === 'am' ? 'በብዛት የተሸጡ ዕቃዎች' : 'Top Selling Products'}
            </h3>
            <button
              onClick={() => onNavigate('products')}
              className="text-xs text-[#5d1123] font-bold hover:underline flex items-center gap-1"
            >
              {language === 'am' ? 'ካታሎግ' : 'Catalog'} <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="divide-y divide-[#e2e2d8]">
            {metrics.topProducts.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#a3a395]">
                {language === 'am' ? 'ምንም የሽያጭ ታሪክ የለም።' : 'No sales history available yet.'}
              </div>
            ) : (
              metrics.topProducts.map((tp, idx) => (
                <div key={tp.productId} className="p-3.5 flex items-center justify-between hover:bg-[#fcf7f4] transition">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#fcf7f4] text-[#5d1123] text-xs font-bold flex items-center justify-center border border-[#ebd8d0]">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#2d2d2d]">{tp.productName}</div>
                      <div className="text-[11px] text-[#7a7a6a]">
                        {tp.unitsSold} {language === 'am' ? 'ቁራጮች ተሸጡ' : 'units sold'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-[#2d2d2d]">{formatCurrency(tp.revenue)}</div>
                    <div className="text-[10px] text-emerald-800 font-semibold">+{formatCurrency(tp.grossProfit)} {language === 'am' ? 'ትርፍ' : 'profit'}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* QUICK EXPENSE BOTTOM SHEET */}
      <BottomSheet isOpen={isQuickExpenseOpen} onClose={() => setIsQuickExpenseOpen(false)} title={language === 'am' ? 'የሱቅ ወጪ መዝግብ' : 'Record Store Expense'}>
        <form onSubmit={handleSaveQuickExpense} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#5d1123] uppercase mb-1">{t('exp.category')}</label>
            <select
              value={expenseData.category}
              onChange={e => setExpenseData({ ...expenseData, category: e.target.value })}
              className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl focus:ring-2 focus:ring-[#5d1123] bg-[#fdfbf9]"
            >
              <option value="Rent & Utilities">{language === 'am' ? 'ኪራይ እና መብራት/ውሃ' : 'Rent & Utilities'}</option>
              <option value="Packaging & Bags">{language === 'am' ? 'የስጦታ ቦርሳ እና ማሸጊያዎች' : 'Packaging & Bags'}</option>
              <option value="Transportation / Freight">{language === 'am' ? 'ትራንስፖርት እና ጭነት' : 'Transportation / Freight'}</option>
              <option value="Staff Salaries & Tea">{language === 'am' ? 'የሰራተኞች ደመወዝ እና ማስተናገጃ' : 'Staff Salaries & Tea'}</option>
              <option value="Maintenance & Supplies">{language === 'am' ? 'የሱቅ ጥገና እና እቃዎች' : 'Maintenance & Supplies'}</option>
              <option value="Miscellaneous Store Expenses">{language === 'am' ? 'ሌሎች አጠቃላይ ወጪዎች' : 'Miscellaneous Store Expenses'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5d1123] uppercase mb-1">{t('exp.amount')}</label>
            <input
              type="number"
              step="0.01"
              required
              value={expenseData.amount}
              onChange={e => setExpenseData({ ...expenseData, amount: e.target.value })}
              placeholder="0.00"
              className="w-full text-lg font-mono font-bold p-3 border border-[#e2e2d8] rounded-xl focus:ring-2 focus:ring-[#5d1123] bg-[#fdfbf9]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5d1123] uppercase mb-1">{t('pos.paymentMethod')}</label>
            <div className="flex flex-wrap gap-2">
              {(settings?.paymentMethods || ['Cash', 'Telebirr', 'Bank Transfer', 'Card']).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setExpenseData({ ...expenseData, paymentMethod: m })}
                  className={`text-xs px-3.5 py-2 rounded-xl font-bold border transition ${
                    expenseData.paymentMethod === m
                      ? 'bg-[#5d1123] text-white border-[#5d1123]'
                      : 'bg-[#fcf7f4] text-[#5d1123] border-[#ebd8d0]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5d1123] uppercase mb-1">{t('exp.memo')}</label>
            <textarea
              rows={2}
              value={expenseData.description}
              onChange={e => setExpenseData({ ...expenseData, description: e.target.value })}
              placeholder={language === 'am' ? 'ምሳሌ፡ 100 የስጦታ ቦርሳዎች ተገዙ' : 'e.g. Purchased 100 gift carry bags'}
              className="w-full text-xs p-2.5 border border-[#e2e2d8] rounded-xl focus:ring-2 focus:ring-[#5d1123] bg-[#fdfbf9]"
            ></textarea>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#e2e2d8]">
            <button
              type="button"
              onClick={() => setIsQuickExpenseOpen(false)}
              className="px-4 py-2 text-xs font-bold border border-[#e2e2d8] rounded-xl hover:bg-[#f5f5f0]"
            >
              {t('ui.cancel')}
            </button>
            <button
              type="submit"
              disabled={savingExpense}
              className="px-5 py-2 bg-[#5d1123] text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-50"
            >
              {savingExpense ? t('ui.loading') : `${t('ui.save')} ✓`}
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};

