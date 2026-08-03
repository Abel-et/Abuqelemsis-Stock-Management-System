import React, { useEffect, useState } from 'react';
import { Sale, ShopSettings } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { formatCurrency } from '../../lib/formatters';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../ui/Toast';
import { AbuqelemsisLogo } from '../AbuqelemsisLogo';
import {
  Receipt,
  Printer,
  Search,
  ShoppingCart,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Wallet,
  CreditCard,
  Building2,
  Smartphone
} from 'lucide-react';

interface CashierSalesViewProps {
  onGoToPos: () => void;
}

export const CashierSalesView: React.FC<CashierSalesViewProps> = ({ onGoToPos }) => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [sales, setSales] = useState<Sale[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  const fetchSalesAndSettings = async () => {
    setLoading(true);
    try {
      const [salesData, settingsData] = await Promise.all([
        apiFetch('/sales'),
        apiFetch('/settings')
      ]);
      setSales(salesData || []);
      setSettings(settingsData || null);
    } catch (err: any) {
      showToast(err.message || 'Failed to load sales history', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSalesAndSettings();
  }, []);

  // Ensure sales are filtered by the logged-in user ID for cashier role
  const mySales = sales.filter(s => {
    if (user?.role !== 'OWNER' && user?.id) {
      return s.cashierId === user.id;
    }
    return true;
  });

  // Filter sales based on search query
  const filteredSales = mySales.filter(s => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      s.saleNumber.toLowerCase().includes(q) ||
      (s.paymentMethod || '').toLowerCase().includes(q) ||
      s.items.some(i => i.productName.toLowerCase().includes(q))
    );
  });

  // Calculate shift/today stats for logged-in cashier
  const completedSales = mySales.filter(s => s.status === 'COMPLETED');
  const totalRevenue = completedSales.reduce((acc, s) => acc + s.totalAmount, 0);

  const getSalesByMethod = (methods: string[]) => {
    return completedSales
      .filter(s => methods.some(m => (s.paymentMethod || '').toLowerCase() === m.toLowerCase()))
      .reduce((acc, s) => acc + s.totalAmount, 0);
  };

  const cashSales = getSalesByMethod(['Cash']);
  const telebirrSales = getSalesByMethod(['Telebirr']);
  const bankSales = getSalesByMethod(['Bank', 'Bank Transfer']);
  const cardSales = getSalesByMethod(['Card', 'Credit Card', 'Debit Card']);

  const getPaymentIcon = (method: string) => {
    const m = (method || '').toLowerCase();
    if (m === 'cash') return <Wallet className="w-3.5 h-3.5 text-amber-700" />;
    if (m === 'telebirr') return <Smartphone className="w-3.5 h-3.5 text-blue-600" />;
    if (m.includes('bank')) return <Building2 className="w-3.5 h-3.5 text-emerald-700" />;
    if (m.includes('card')) return <CreditCard className="w-3.5 h-3.5 text-purple-600" />;
    return <Wallet className="w-3.5 h-3.5 text-stone-600" />;
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#5d1123] text-amber-200 rounded-xl">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-serif text-stone-900">
                {language === 'am' ? 'የእኔ የፈረቃ ሽያጭ ታሪክ' : 'My Shift Sales History'}
              </h1>
              <p className="text-xs text-stone-500">
                {language === 'am'
                  ? `ካሼር: ${user?.name || ''} • በፈረቃዎት የተመዘገቡ ሽያጮች`
                  : `Cashier: ${user?.name || ''} • Total transactions recorded in your shift`}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchSalesAndSettings}
            disabled={loading}
            className="p-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl transition"
            title={language === 'am' ? 'አድስ' : 'Refresh'}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={onGoToPos}
            className="bg-[#5d1123] hover:bg-[#4a0d1b] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-2"
          >
            <ShoppingCart className="w-4 h-4 text-amber-300" />
            <span>{language === 'am' ? 'ወደ ካሼር መሸጫ ቦታ ሂድ (POS)' : 'Open Cashier Terminal (POS)'}</span>
          </button>
        </div>
      </div>

      {/* Shift Overview Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs">
          <span className="text-[11px] font-bold text-stone-500 uppercase block">
            {language === 'am' ? 'ጠቅላላ ገቢ' : 'Total Revenue'}
          </span>
          <div className="text-lg sm:text-xl font-mono font-bold text-[#5d1123] mt-1">
            {formatCurrency(totalRevenue)}
          </div>
          <p className="text-[10px] text-stone-400 mt-0.5">
            {completedSales.length} {language === 'am' ? 'ተጠናቀቁ ሽያጮች' : 'completed sales'}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs">
          <span className="text-[11px] font-bold text-amber-800 uppercase block flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5" />
            {language === 'am' ? 'በጥሬ ገንዘብ' : 'Cash'}
          </span>
          <div className="text-lg sm:text-xl font-mono font-bold text-stone-900 mt-1">
            {formatCurrency(cashSales)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs">
          <span className="text-[11px] font-bold text-blue-700 uppercase block flex items-center gap-1">
            <Smartphone className="w-3.5 h-3.5" />
            Telebirr
          </span>
          <div className="text-lg sm:text-xl font-mono font-bold text-stone-900 mt-1">
            {formatCurrency(telebirrSales)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs">
          <span className="text-[11px] font-bold text-emerald-700 uppercase block flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5" />
            {language === 'am' ? 'በባንክ ሂሳብ' : 'Bank Transfer'}
          </span>
          <div className="text-lg sm:text-xl font-mono font-bold text-stone-900 mt-1">
            {formatCurrency(bankSales)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs col-span-2 lg:col-span-1">
          <span className="text-[11px] font-bold text-purple-700 uppercase block flex items-center gap-1">
            <CreditCard className="w-3.5 h-3.5" />
            {language === 'am' ? 'በካርድ' : 'Card'}
          </span>
          <div className="text-lg sm:text-xl font-mono font-bold text-stone-900 mt-1">
            {formatCurrency(cardSales)}
          </div>
        </div>
      </div>

      {/* Search Filter Bar */}
      <div className="bg-white p-3 rounded-2xl border border-stone-200 shadow-2xs flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={
              language === 'am'
                ? 'በደረሰኝ ቁጥር፣ በዕቃ ስም ወይም የክፍያ መንገድ ፈልግ...'
                : 'Search by receipt #, product name or payment method...'
            }
            className="w-full pl-9 pr-4 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-800"
          />
        </div>
      </div>

      {/* Sales History List */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-xs font-bold text-stone-800 uppercase tracking-wider">
            {language === 'am' ? 'የተመዘገቡ የሽያጭ ደረሰኞች' : 'Recorded Sales Transactions'}
          </h3>
          <span className="text-xs font-mono text-stone-500">
            {filteredSales.length} {language === 'am' ? 'ደረሰኞች' : 'receipts'}
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-stone-500">
            <div className="w-6 h-6 border-2 border-amber-800 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            {language === 'am' ? 'የሽያጭ መረጃ በመጫን ላይ...' : 'Loading sales data...'}
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="p-12 text-center text-stone-500 space-y-3">
            <Receipt className="w-10 h-10 mx-auto text-stone-300" />
            <div className="font-bold text-sm text-stone-800">
              {language === 'am' ? 'ምንም የሽያጭ ደረሰኝ አልተገኘም' : 'No sales records found'}
            </div>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              {language === 'am'
                ? 'በዚህ ፈረቃ እስካሁን የተመዘገበ ሽያጭ የለም ወይም ፍለጋዎ ውጤት አላገኘም።'
                : 'No sales have been made in this shift yet, or your search query did not match any sales.'}
            </p>
            <button
              onClick={onGoToPos}
              className="inline-flex items-center gap-2 bg-[#5d1123] text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              <ShoppingCart className="w-4 h-4 text-amber-300" />
              <span>{language === 'am' ? 'ወደ ካሼር መሸጫ ሂድ' : 'Go to POS Terminal'}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {filteredSales.map(sale => (
              <div
                key={sale.id}
                className="p-4 hover:bg-stone-50/70 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-stone-900 text-sm">
                      {sale.saleNumber}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        sale.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-red-50 text-red-800 border border-red-200'
                      }`}
                    >
                      {sale.status === 'COMPLETED' ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <XCircle className="w-3 h-3 text-red-600" />
                      )}
                      {sale.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-stone-500 text-[11px]">
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3 text-stone-400" />
                      {new Date(sale.saleDate).toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-stone-100 font-medium text-stone-700">
                      {getPaymentIcon(sale.paymentMethod)}
                      {sale.paymentMethod}
                    </span>
                  </div>

                  <div className="text-stone-600 font-medium text-[11px] pt-0.5">
                    {sale.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                  <div className="text-right">
                    <span className="text-[10px] text-stone-400 uppercase font-semibold block">
                      {language === 'am' ? 'ጠቅላላ ዋጋ' : 'Total Amount'}
                    </span>
                    <span className="font-mono font-bold text-[#5d1123] text-base">
                      {formatCurrency(sale.totalAmount)}
                    </span>
                  </div>

                  <button
                    onClick={() => setSelectedSale(sale)}
                    className="bg-stone-100 hover:bg-[#5d1123] hover:text-white text-stone-800 px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>{language === 'am' ? 'ደረሰኝ እይ' : 'View Receipt'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* PRINTABLE RECEIPT MODAL */}
      {selectedSale && (
        <div className="fixed inset-0 bg-stone-900/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#fcfcfb] rounded-3xl shadow-2xl border border-[#ebd8d0] w-full max-w-xs overflow-hidden text-[#2d2d2d]">
            <div className="p-5 text-center font-mono text-xs space-y-2 border-b border-[#e2e2d8]">
              <div className="flex justify-center mb-1">
                <AbuqelemsisLogo variant="badge" />
              </div>
              <h3 className="font-serif font-bold text-base text-[#5d1123]">
                {settings?.shopName || t('app.fullname')}
              </h3>
              <p className="text-[10px] text-[#7a7a6a]">
                {settings?.address ||
                  (language === 'am' ? 'አዲስ አበባ፣ ኢትዮጵያ' : 'Addis Ababa, Ethiopia')}
              </p>

              <div className="border-t border-b border-dashed border-[#ebd8d0] py-2 text-left space-y-1 text-[10px]">
                <div>
                  {language === 'am' ? 'ደረሰኝ ቁጥር:' : 'Receipt:'}{' '}
                  <span className="font-bold">{selectedSale.saleNumber}</span>
                </div>
                <div>
                  {language === 'am' ? 'ቀን:' : 'Date:'}{' '}
                  {new Date(selectedSale.saleDate).toLocaleString()}
                </div>
                <div>
                  {language === 'am' ? 'ካሼር:' : 'Cashier:'} {selectedSale.cashierName}
                </div>
                <div>
                  {language === 'am' ? 'የክፍያ መንገድ:' : 'Method:'}{' '}
                  <span className="font-bold">{selectedSale.paymentMethod}</span>
                </div>
              </div>

              <div className="space-y-1 text-left text-[11px]">
                {selectedSale.items.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="truncate pr-1">
                      {item.quantity}x {item.productName}
                    </span>
                    <span className="font-bold">{formatCurrency(item.totalSellingPrice)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-[#ebd8d0] pt-2 flex justify-between font-bold text-sm text-[#2d2d2d]">
                <span>{language === 'am' ? 'ጠቅላላ ድምር:' : 'TOTAL:'}</span>
                <span className="text-[#5d1123]">{formatCurrency(selectedSale.totalAmount)}</span>
              </div>
            </div>

            <div className="p-3 bg-[#fcf7f4] flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 bg-[#5d1123] text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 hover:bg-[#4a0d1b] transition"
              >
                <Printer className="w-4 h-4 text-amber-300" />{' '}
                {language === 'am' ? 'ሕትመት (Print)' : 'Print'}
              </button>
              <button
                onClick={() => setSelectedSale(null)}
                className="bg-[#f5f5f0] border border-[#e2e2d8] text-[#2d2d2d] text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-[#e8e8df]"
              >
                {language === 'am' ? 'ዝጋ' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
