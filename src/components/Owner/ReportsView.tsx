import React, { useEffect, useState } from 'react';
import { ReportSummary } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { useLanguage } from '../../context/LanguageContext';
import {
  BarChart3,
  Calendar,
  PackageCheck,
  TrendingUp,
  ArrowUpDown,
  BookOpen,
  HelpCircle,
  CheckCircle2,
  Info
} from 'lucide-react';

export const ReportsView: React.FC = () => {
  const { language } = useLanguage();
  const [reportType, setReportType] = useState<'PL' | 'BREAKDOWN' | 'INVENTORY'>('BREAKDOWN');
  const [breakdownTimeframe, setBreakdownTimeframe] = useState<'weekly' | 'monthly'>('weekly');
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [breakdown, setBreakdown] = useState<any | null>(null);
  const [inventoryReport, setInventoryReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [showGuide, setShowGuide] = useState(true);

  // Date & Account range filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentAccount, setPaymentAccount] = useState('ALL');

  const loadReports = async () => {
    setLoading(true);
    try {
      const queryParams: string[] = [];
      if (startDate && endDate) {
        queryParams.push(`startDate=${startDate}`, `endDate=${endDate}`);
      }
      if (paymentAccount && paymentAccount !== 'ALL') {
        queryParams.push(`paymentMethod=${encodeURIComponent(paymentAccount)}`);
      }
      const queryString = queryParams.length > 0 ? `?${queryParams.join('&')}` : '';

      const [sumData, bdData, invData] = await Promise.all([
        apiFetch<ReportSummary>(`/reports/summary${queryString}`),
        apiFetch<any>(`/reports/breakdown?timeframe=${breakdownTimeframe}`),
        apiFetch<any>('/reports/inventory-valuation')
      ]);
      setSummary(sumData);
      setBreakdown(bdData);
      setInventoryReport(invData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [startDate, endDate, paymentAccount, breakdownTimeframe]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-stone-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-800" />
            Financial & Weekly / Monthly Reports
            <span className="text-xs font-sans font-medium text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
              የፋይናንስ እና የትርፍ ሪፖርት
            </span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Clear itemized reports on what was sold, what was purchased, operating expenses, and net profit.
            <span className="block text-stone-600 font-medium text-[11px] mt-0.5">
              የተሸጡ ዕቃዎች፣ የግዢ ወጪዎች፣ የሥራ ማስኬጃ ወጪዎች እና የተጣራ የትርፍ መጠን ግልጽ ዝርዝር መግለጫ።
            </span>
          </p>
        </div>

        {/* Date & Account Filter Inputs */}
        <div className="flex flex-wrap items-center gap-2 bg-stone-50 p-2 rounded-xl border border-stone-200 text-xs">
          <div className="flex items-center gap-1">
            <span className="font-bold text-stone-600 text-[11px] uppercase">Account:</span>
            <select
              value={paymentAccount}
              onChange={e => setPaymentAccount(e.target.value)}
              className="p-1 border border-stone-300 rounded bg-white text-stone-800 font-medium text-xs"
            >
              <option value="ALL">All Accounts (ሁሉም አካውንት)</option>
              <option value="Cash">Cash (ጥሬ ገንዘብ)</option>
              <option value="Telebirr">Telebirr (ቴሌብር)</option>
              <option value="CBE Birr">CBE Birr (ሲቢኢ ብር)</option>
              <option value="Bank Transfer">Bank Transfer (ባንክ)</option>
              <option value="Credit">Credit / Loan (በብድር)</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 border-l border-stone-300 pl-2">
            <Calendar className="w-3.5 h-3.5 text-stone-400" />
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="p-1 border border-stone-300 rounded bg-white text-stone-800 font-mono"
            />
            <span className="text-stone-400 font-bold">{language === 'am' ? 'እስከ' : 'to'}</span>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="p-1 border border-stone-300 rounded bg-white text-stone-800 font-mono"
            />
            {(startDate || endDate || paymentAccount !== 'ALL') && (
              <button
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setPaymentAccount('ALL');
                }}
                className="text-amber-800 font-semibold hover:underline ml-1"
              >
                {language === 'am' ? 'አፅዳ' : 'Reset'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Financial Literacy Guide Callout Box */}
      <div className="bg-amber-50/80 border border-amber-300 rounded-2xl p-4 shadow-2xs">
        <div className="flex items-center justify-between cursor-pointer" onClick={() => setShowGuide(!showGuide)}>
          <div className="flex items-center gap-2 text-amber-950 font-bold text-xs">
            <BookOpen className="w-4 h-4 text-amber-800" />
            <span>Accounting & Financial Literacy Guide for Owners (የሂሳብ ቃላት ማብራሪያ ለሱቅ ባለቤቶች)</span>
          </div>
          <button className="text-xs text-amber-800 font-semibold hover:underline flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" />
            {showGuide ? (language === 'am' ? 'ማብራሪያውን ደብቅ' : 'Hide Guide') : (language === 'am' ? 'ማብራሪያውን አሳይ' : 'Show Guide')}
          </button>
        </div>

        {showGuide && (
          <div className="mt-3 pt-3 border-t border-amber-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div className="bg-white p-2.5 rounded-xl border border-amber-200 space-y-1">
              <div className="font-bold text-stone-900">1. Sales Revenue (የሽያጭ ገቢ)</div>
              <p className="text-[11px] text-stone-600 leading-tight">
                ከደንበኞች የተሰበሰበ ጠቅላላ የገንዘብ መጠን። (Gross cash received from sales)
              </p>
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-amber-200 space-y-1">
              <div className="font-bold text-stone-900">2. COGS (የተሸጡ ዕቃዎች ግዢ ወጪ)</div>
              <p className="text-[11px] text-stone-600 leading-tight">
                ለተሸጡት ዕቃዎች ለአቅራቢዎች የተከፈለ የመጀመሪያ የካፒታል ወጪ።
              </p>
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-amber-200 space-y-1">
              <div className="font-bold text-emerald-950">3. Gross Profit (ጠቅላላ ትርፍ)</div>
              <p className="text-[11px] text-emerald-800 leading-tight">
                የሽያጭ ገቢ ሲቀነስ የዕቃዎቹ ግዢ ወጪ (የሱቅ ወጪዎች ሳይቀነሱ)።
              </p>
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-amber-200 space-y-1">
              <div className="font-bold text-rose-950">4. Operating Expenses (የሥራ ማስኬጃ ወጪ)</div>
              <p className="text-[11px] text-rose-800 leading-tight">
                ሱቁን ለማንቀሳቀስ የወጡ ወጪዎች (ኪራይ፣ መብራት/ውሃ፣ ደመወዝ፣ ትራንስፖርት)።
              </p>
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-amber-300 bg-amber-100/50 space-y-1 col-span-1 sm:col-span-2 lg:col-span-1">
              <div className="font-bold text-amber-950">5. Net Profit (የተጣራ የሥራ ትርፍ)</div>
              <p className="text-[11px] text-amber-900 leading-tight font-medium">
                ሁሉንም የዕቃና የሱቅ ወጪዎች ተቀንሰው ለባለቤቱ የተረፈው እውነተኛ ትርፍ።
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Report Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-2">
        <button
          onClick={() => setReportType('BREAKDOWN')}
          className={`text-xs px-4 py-2 rounded-lg font-bold transition flex items-center gap-1.5 ${
            reportType === 'BREAKDOWN' ? 'bg-amber-800 text-white shadow-xs' : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Weekly & Monthly Clear Breakdown</span>
          <span className="text-[10px] font-normal opacity-90">(ሳምንታዊ እና ወርሃዊ ዝርዝር)</span>
        </button>
        <button
          onClick={() => setReportType('PL')}
          className={`text-xs px-4 py-2 rounded-lg font-bold transition flex items-center gap-1.5 ${
            reportType === 'PL' ? 'bg-amber-800 text-white shadow-xs' : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
          }`}
        >
          <span>P&L Income Statement</span>
          <span className="text-[10px] font-normal opacity-90">(የትርፍ እና ከሳራ መግለጫ)</span>
        </button>
        <button
          onClick={() => setReportType('INVENTORY')}
          className={`text-xs px-4 py-2 rounded-lg font-bold transition flex items-center gap-1.5 ${
            reportType === 'INVENTORY' ? 'bg-amber-800 text-white shadow-xs' : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
          }`}
        >
          <span>Inventory Asset Valuation</span>
          <span className="text-[10px] font-normal opacity-90">(የስቶክ/ክምችት ሀብት ግምገማ)</span>
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-stone-500">
          <div className="w-6 h-6 border-2 border-amber-800 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          {language === 'am' ? 'የሪፖርት መረጃዎችን በማዘጋጀት ላይ...' : 'Generating report tables...'}
        </div>
      ) : reportType === 'BREAKDOWN' && breakdown ? (
        <div className="space-y-6">
          {/* Weekly / Monthly Toggle */}
          <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-amber-950">
                {language === 'am' ? 'የሪፖርት ጊዜ ገደብ:' : 'Report Timeframe:'}
              </span>
              <div className="bg-white p-1 rounded-xl border border-amber-200 flex items-center gap-1">
                <button
                  onClick={() => setBreakdownTimeframe('weekly')}
                  className={`text-xs px-3 py-1.5 rounded-lg font-bold transition ${
                    breakdownTimeframe === 'weekly' ? 'bg-amber-800 text-white shadow-xs' : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  {language === 'am' ? 'የሳምንት ሪፖርት (ያለፉት 7 ቀናት)' : 'Weekly Report (Last 7 Days)'}
                </button>
                <button
                  onClick={() => setBreakdownTimeframe('monthly')}
                  className={`text-xs px-3 py-1.5 rounded-lg font-bold transition ${
                    breakdownTimeframe === 'monthly' ? 'bg-amber-800 text-white shadow-xs' : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  {language === 'am' ? 'የወር ሪፖርት (ያለፉት 30 ቀናት)' : 'Monthly Report (Last 30 Days)'}
                </button>
              </div>
            </div>

            <div className="text-xs text-amber-900 font-semibold">
              {language === 'am' ? 'ከዚህ ቀን ጀምሮ ያለው መረጃ:' : 'Showing activity since'}{' '}
              <span className="font-mono bg-white px-2 py-0.5 rounded border border-amber-300">{breakdown.cutoffDateStr}</span>
            </div>
          </div>

          {/* Account Income Breakdown Section */}
          {summary?.accountIncome && summary.accountIncome.length > 0 && (
            <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
              <div className="flex justify-between items-center border-b border-stone-100 pb-2">
                <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                  <ArrowUpDown className="w-4 h-4 text-amber-800" />
                  Income Distribution by Account / Payment Method (የገቢ አካውንት ዝርዝር)
                </h3>
                <span className="text-[11px] font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  Total Accounts: {summary.accountIncome.length}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {summary.accountIncome.map((acc, i) => (
                  <div
                    key={i}
                    onClick={() => setPaymentAccount(acc.paymentMethod)}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      paymentAccount === acc.paymentMethod
                        ? 'bg-amber-100/70 border-amber-400 ring-2 ring-amber-500/20'
                        : 'bg-stone-50 border-stone-200 hover:border-amber-300'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-stone-600 uppercase flex items-center justify-between">
                      <span>{acc.paymentMethod}</span>
                      <span className="text-[10px] text-stone-400">#{acc.count} sales</span>
                    </div>
                    <div className="text-lg font-bold font-mono text-stone-900 mt-1">
                      {acc.amount.toFixed(2)} <span className="text-[10px] font-normal text-stone-500">ETB</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 shadow-2xs">
              <span className="text-xs text-emerald-800 font-bold uppercase tracking-wider block">
                What They Sold (Revenue)
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold block">
                የተሸጡ ዕቃዎች ገቢ
              </span>
              <div className="text-2xl font-bold font-mono text-emerald-900 mt-1">
                {breakdown.summary.salesRevenue.toFixed(2)} ETB
              </div>
              <p className="text-[11px] text-emerald-700 mt-0.5">Gross Sales Inflow</p>
            </div>

            <div className="p-4 bg-blue-50 rounded-2xl border border-blue-200 shadow-2xs">
              <span className="text-xs text-blue-800 font-bold uppercase tracking-wider block">
                What They Purchased
              </span>
              <span className="text-[11px] text-blue-700 font-semibold block">
                የተገዙ ዕቃዎች ወጪ
              </span>
              <div className="text-2xl font-bold font-mono text-blue-900 mt-1">
                {breakdown.summary.totalPurchasesCost.toFixed(2)} ETB
              </div>
              <p className="text-[11px] text-blue-700 mt-0.5">{breakdown.purchases.ordersCount} supplier orders</p>
            </div>

            <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 shadow-2xs">
              <span className="text-xs text-rose-800 font-bold uppercase tracking-wider block">
                Operating Expenses
              </span>
              <span className="text-[11px] text-rose-700 font-semibold block">
                የሥራ ማስኬጃ ወጪዎች
              </span>
              <div className="text-2xl font-bold font-mono text-rose-900 mt-1">
                {breakdown.summary.totalExpenses.toFixed(2)} ETB
              </div>
              <p className="text-[11px] text-rose-700 mt-0.5">{breakdown.expenses.items.length} expense records</p>
            </div>

            <div className="p-4 bg-amber-100/80 rounded-2xl border border-amber-300 shadow-2xs">
              <span className="text-xs text-amber-950 font-bold uppercase tracking-wider block">
                Net Operating Profit
              </span>
              <span className="text-[11px] text-amber-900 font-semibold block">
                የተጣራ የሥራ ትርፍ
              </span>
              <div className="text-2xl font-bold font-mono text-amber-950 mt-1">
                {breakdown.summary.netProfit.toFixed(2)} ETB
              </div>
              <p className="text-[11px] text-amber-900 font-semibold mt-0.5">Gross Profit - Operating Expenses</p>
            </div>
          </div>

          {/* SECTION 1: What They Sold */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-stone-100 pb-3 gap-2">
              <div>
                <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                  <PackageCheck className="w-4 h-4 text-emerald-700" />
                  1. What They Sold ({breakdownTimeframe === 'weekly' ? 'Weekly' : 'Monthly'} Sales List)
                </h3>
                <p className="text-xs text-stone-500 font-medium">የተሸጡ ዕቃዎች ዝርዝር መግለጫ</p>
              </div>
              <span className="text-xs font-mono font-bold bg-emerald-100 text-emerald-900 px-3 py-1 rounded-full w-fit">
                Total Revenue: {breakdown.sales.totalRevenue.toFixed(2)} ETB
              </span>
            </div>

            {breakdown.sales.soldItems.length === 0 ? (
              <p className="text-xs text-stone-400 py-4 text-center">No completed sales recorded in this timeframe.</p>
            ) : (
              <div className="space-y-1">
                <div className="text-[10px] text-amber-800 font-medium sm:hidden flex items-center gap-1">
                  ↔ Swipe table left/right to view all columns (ሠንጠረዡን ወደ ጎን ያንሸራትቱ)
                </div>
                <div className="border border-stone-200 rounded-xl overflow-x-auto bg-white">
                  <table className="w-full min-w-[500px] text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-stone-50 text-stone-600 font-semibold border-b border-stone-200 uppercase tracking-wider">
                        <th className="py-2.5 px-4">Product Name (የዕቃው ስም)</th>
                        <th className="py-2.5 px-4 text-center">Quantity Sold (የተሸጠው ብዛት)</th>
                        <th className="py-2.5 px-4 text-right">Total Sales Revenue (ጠቅላላ ገቢ)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 font-medium text-stone-800">
                      {breakdown.sales.soldItems.map((item: any) => (
                        <tr key={item.productId} className="hover:bg-stone-50 transition">
                          <td className="py-2.5 px-4 font-bold text-stone-900">{item.productName}</td>
                          <td className="py-2.5 px-4 text-center font-bold font-mono">{item.quantitySold} units</td>
                          <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-800">
                            {Number(item.totalRevenue).toFixed(2)} ETB
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: What They Purchased */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-stone-100 pb-3 gap-2">
              <div>
                <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-700" />
                  2. What They Purchased (Supplier Orders List)
                </h3>
                <p className="text-xs text-stone-500 font-medium">ከአቅራቢዎች የተገዙ ዕቃዎች ዝርዝር</p>
              </div>
              <span className="text-xs font-mono font-bold bg-blue-100 text-blue-900 px-3 py-1 rounded-full w-fit">
                Total Purchased Cost: {breakdown.purchases.totalCost.toFixed(2)} ETB
              </span>
            </div>

            {breakdown.purchases.items.length === 0 ? (
              <p className="text-xs text-stone-400 py-4 text-center">No supplier purchases recorded in this timeframe.</p>
            ) : (
              <div className="space-y-1">
                <div className="text-[10px] text-amber-800 font-medium sm:hidden flex items-center gap-1">
                  ↔ Swipe table left/right to view all columns (ሠንጠረዡን ወደ ጎን ያንሸራትቱ)
                </div>
                <div className="border border-stone-200 rounded-xl overflow-x-auto bg-white">
                  <table className="w-full min-w-[600px] text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-stone-50 text-stone-600 font-semibold border-b border-stone-200 uppercase tracking-wider">
                        <th className="py-2.5 px-4">Purchase No. (የግዢ ቁጥር)</th>
                        <th className="py-2.5 px-4">Supplier Name (የአቅራቢው ስም)</th>
                        <th className="py-2.5 px-4">Date (ቀን)</th>
                        <th className="py-2.5 px-4">Status (ሁኔታ)</th>
                        <th className="py-2.5 px-4 text-right">Total Cost (ጠቅላላ ወጪ)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 font-medium text-stone-800">
                      {breakdown.purchases.items.map((p: any) => (
                        <tr key={p.id} className="hover:bg-stone-50 transition">
                          <td className="py-2.5 px-4 font-mono font-bold text-stone-900">{p.purchaseNumber}</td>
                          <td className="py-2.5 px-4 font-medium text-stone-700">{p.supplierName}</td>
                          <td className="py-2.5 px-4 font-mono text-stone-500">{p.purchaseDate}</td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                p.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-bold text-blue-900">
                            {Number(p.totalCost).toFixed(2)} ETB
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 3: What Was Their Expense */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-stone-100 pb-3 gap-2">
              <div>
                <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                  <ArrowUpDown className="w-4 h-4 text-rose-700" />
                  3. What Was Their Expense (Operating Expense List)
                </h3>
                <p className="text-xs text-stone-500 font-medium">የወጡ የሥራ ማስኬጃ ወጪዎች ዝርዝር</p>
              </div>
              <span className="text-xs font-mono font-bold bg-rose-100 text-rose-900 px-3 py-1 rounded-full w-fit">
                Total Expenses: {breakdown.expenses.totalAmount.toFixed(2)} ETB
              </span>
            </div>

            {breakdown.expenses.items.length === 0 ? (
              <p className="text-xs text-stone-400 py-4 text-center">No operating expenses recorded in this timeframe.</p>
            ) : (
              <div className="space-y-1">
                <div className="text-[10px] text-amber-800 font-medium sm:hidden flex items-center gap-1">
                  ↔ Swipe table left/right to view all columns (ሠንጠረዡን ወደ ጎን ያንሸራትቱ)
                </div>
                <div className="border border-stone-200 rounded-xl overflow-x-auto bg-white">
                  <table className="w-full min-w-[600px] text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-stone-50 text-stone-600 font-semibold border-b border-stone-200 uppercase tracking-wider">
                        <th className="py-2.5 px-4">Expense No. (የወጪ ቁጥር)</th>
                        <th className="py-2.5 px-4">Category (ምድብ)</th>
                        <th className="py-2.5 px-4">Date (ቀን)</th>
                        <th className="py-2.5 px-4">Description (መግለጫ)</th>
                        <th className="py-2.5 px-4 text-right">Amount (የገንዘብ መጠን)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 font-medium text-stone-800">
                      {breakdown.expenses.items.map((e: any) => (
                        <tr key={e.id} className="hover:bg-stone-50 transition">
                          <td className="py-2.5 px-4 font-mono font-bold text-stone-900">{e.expenseNumber}</td>
                          <td className="py-2.5 px-4 font-semibold text-stone-700">{e.categoryName}</td>
                          <td className="py-2.5 px-4 font-mono text-stone-500">{e.expenseDate}</td>
                          <td className="py-2.5 px-4 text-stone-600">{e.description}</td>
                          <td className="py-2.5 px-4 text-right font-mono font-bold text-rose-800">
                            {Number(e.amount).toFixed(2)} ETB
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : reportType === 'PL' && summary ? (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-6 space-y-6">
          <div>
            <h3 className="text-base font-serif font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
              Income & Expense Statement (P&L)
            </h3>
            <p className="text-xs text-stone-500 font-medium mt-0.5">
              የትርፍ እና ከሳራ መግለጫ (የገቢዎች፣ የዕቃ ግዢ ወጪ፣ የሱቅ ወጪዎች እና የተጣራ ትርፍ ማጠቃለያ)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200">
              <span className="text-xs text-stone-700 font-bold block">Sales Revenue</span>
              <span className="text-[11px] text-stone-500 block">የጠቅላላ ሽያጭ ገቢ</span>
              <div className="text-2xl font-bold font-mono text-stone-900 mt-1">{summary.totalSalesRevenue.toFixed(2)} ETB</div>
              <p className="text-[11px] text-stone-500 mt-0.5">{summary.totalUnitsSold} items sold ({summary.totalUnitsSold} ዕቃዎች ተሸጠዋል)</p>
            </div>

            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200">
              <span className="text-xs text-stone-700 font-bold block">Cost of Goods Sold (COGS)</span>
              <span className="text-[11px] text-stone-500 block">የተሸጡ ዕቃዎች የግዢ ወጪ</span>
              <div className="text-2xl font-bold font-mono text-stone-800 mt-1">{summary.cogsAmount.toFixed(2)} ETB</div>
              <p className="text-[11px] text-stone-500 mt-0.5">Wholesale cost of goods sold (ለአቅራቢ የወጣ የመጀመሪያ ዋጋ)</p>
            </div>

            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="text-xs text-emerald-900 font-bold block">Gross Profit</span>
              <span className="text-[11px] text-emerald-800 block">ጠቅላላ ትርፍ (ያልተጣራ)</span>
              <div className="text-2xl font-bold font-mono text-emerald-800 mt-1">{summary.grossProfit.toFixed(2)} ETB</div>
              <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">{summary.grossMarginPercent.toFixed(1)}% Gross Margin (የጠቅላላ ትርፍ ህዳግ)</p>
            </div>

            <div className="p-4 bg-amber-100/70 rounded-xl border border-amber-300">
              <span className="text-xs text-amber-950 font-bold block">Net Operating Profit</span>
              <span className="text-[11px] text-amber-900 block">የተጣራ የሥራ ትርፍ</span>
              <div className="text-2xl font-bold font-mono text-amber-950 mt-1">{summary.netProfit.toFixed(2)} ETB</div>
              <p className="text-[11px] text-amber-900 font-semibold mt-0.5">{summary.netMarginPercent.toFixed(1)}% Net Margin (የተጣራ ትርፍ ህዳግ)</p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] text-amber-800 font-medium sm:hidden flex items-center gap-1">
              ↔ Swipe table left/right to view all columns (ሠንጠረዡን ወደ ጎን ያንሸራትቱ)
            </div>
            <div className="border border-stone-200 rounded-xl overflow-x-auto bg-white">
              <table className="w-full min-w-[500px] text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-stone-100 text-stone-700 font-bold uppercase tracking-wider border-b border-stone-200">
                    <th className="py-3 px-4">Financial Metric (የፋይናንስ መለኪያ)</th>
                    <th className="py-3 px-4 text-right">Amount (ETB) (መጠን በብር)</th>
                    <th className="py-3 px-4 text-right">% of Revenue (ከገቢው ያለው %)</th>
                  </tr>
                </thead>
              <tbody className="divide-y divide-stone-100 font-medium text-stone-800">
                <tr>
                  <td className="py-3 px-4 font-bold text-stone-900">
                    Gross Sales Revenue
                    <span className="block text-stone-500 text-[11px] font-normal">የጠቅላላ ሽያጭ ገቢ</span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-stone-900">{summary.totalSalesRevenue.toFixed(2)} ETB</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold">100.0%</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-stone-700">
                    Less: Wholesale Cost of Goods Sold (COGS)
                    <span className="block text-stone-500 text-[11px] font-normal">ሲቀነስ፡ የተሸጡ ዕቃዎች የመጀመሪያ የግዢ ወጪ</span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-stone-700 font-semibold">-{summary.cogsAmount.toFixed(2)} ETB</td>
                  <td className="py-3 px-4 text-right font-mono">
                    {summary.totalSalesRevenue > 0 ? ((summary.cogsAmount / summary.totalSalesRevenue) * 100).toFixed(1) : 0}%
                  </td>
                </tr>
                <tr className="bg-emerald-50/70 font-bold text-emerald-950">
                  <td className="py-3 px-4">
                    Gross Profit
                    <span className="block text-emerald-800 text-[11px] font-normal">ጠቅላላ ትርፍ (ከዕቃ ግዢ ወጪ በኋላ ያለው)</span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold">{summary.grossProfit.toFixed(2)} ETB</td>
                  <td className="py-3 px-4 text-right font-mono font-bold">{summary.grossMarginPercent.toFixed(1)}%</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-stone-700">
                    Less: Shop Operating Expenses (OpEx)
                    <span className="block text-stone-500 text-[11px] font-normal">ሲቀነስ፡ የሱቅ የሥራ ማስኬጃ ወጪዎች (ኪራይ፣ መብራት፣ ደመወዝ ወዘተ)</span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-stone-700 font-semibold">-{summary.operatingExpenses.toFixed(2)} ETB</td>
                  <td className="py-3 px-4 text-right font-mono">
                    {summary.totalSalesRevenue > 0 ? ((summary.operatingExpenses / summary.totalSalesRevenue) * 100).toFixed(1) : 0}%
                  </td>
                </tr>
                <tr className="bg-amber-100/90 font-bold text-amber-950 text-sm border-t-2 border-amber-300">
                  <td className="py-3.5 px-4">
                    Net Operating Profit
                    <span className="block text-amber-900 text-[11px] font-normal">የተጣራ የሥራ ትርፍ (ሁሉንም ወጪዎች ተቀንሶ ለባለቤቱ የሚቀረው)</span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold">{summary.netProfit.toFixed(2)} ETB</td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold">{summary.netMarginPercent.toFixed(1)}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    ) : reportType === 'INVENTORY' && inventoryReport ? (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-6 space-y-6">
          <div className="border-b border-stone-100 pb-3">
            <h3 className="text-base font-serif font-bold text-stone-900 uppercase tracking-wider">
              Inventory Asset Valuation & Stock Health Report
            </h3>
            <p className="text-xs text-stone-500 font-medium mt-0.5">
              የስቶክ/ክምችት ሀብት ግምገማ (በግዢ ዋጋ የተያዘ ንብረት እና በመሸጫ ዋጋ የሚጠበቅ ገቢ)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200">
              <span className="text-xs text-stone-700 font-bold block">Total In-Stock Items</span>
              <span className="text-[11px] text-stone-500 block">በክምችት ላይ ያለ ጠቅላላ ዕቃ</span>
              <div className="text-2xl font-bold font-mono text-stone-900 mt-1">{inventoryReport.totalQuantity} units</div>
              <p className="text-[11px] text-stone-400 mt-0.5">Across {inventoryReport.totalProductsCount} products</p>
            </div>

            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200">
              <span className="text-xs text-stone-700 font-bold block">Inventory Cost Asset Value</span>
              <span className="text-[11px] text-stone-500 block">በግዢ ዋጋ የተገመተ የሃብት መጠን</span>
              <div className="text-2xl font-bold font-mono text-stone-800 mt-1">{inventoryReport.totalValueCost.toFixed(2)} ETB</div>
              <p className="text-[11px] text-stone-400 mt-0.5">At wholesale cost</p>
            </div>

            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200">
              <span className="text-xs text-stone-700 font-bold block">Inventory Retail Value</span>
              <span className="text-[11px] text-stone-500 block">በመሸጫ ዋጋ የሚጠበቅ ጠቅላላ ገቢ</span>
              <div className="text-2xl font-bold font-mono text-stone-900 mt-1">{inventoryReport.totalValueRetail.toFixed(2)} ETB</div>
              <p className="text-[11px] text-stone-400 mt-0.5">Expected full retail revenue</p>
            </div>

            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="text-xs text-emerald-900 font-bold block">Potential Retail Gross Margin</span>
              <span className="text-[11px] text-emerald-800 block">ከስቶኩ ሽያጭ የሚጠበቅ ጠቅላላ ትርፍ</span>
              <div className="text-2xl font-bold font-mono text-emerald-800 mt-1">{inventoryReport.potentialProfit.toFixed(2)} ETB</div>
              <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">If all current stock is sold</p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] text-amber-800 font-medium sm:hidden flex items-center gap-1">
              ↔ Swipe table left/right to view all columns (ሠንጠረዡን ወደ ጎን ያንሸራትቱ)
            </div>
            <div className="border border-stone-200 rounded-xl overflow-x-auto bg-white">
              <table className="w-full min-w-[850px] text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-stone-100 text-stone-700 font-bold uppercase tracking-wider border-b border-stone-200">
                    <th className="py-2.5 px-4">Product Name (የዕቃው ስም)</th>
                  <th className="py-2.5 px-4">SKU</th>
                  <th className="py-2.5 px-4">Category (ምድብ)</th>
                  <th className="py-2.5 px-4">Qty On Hand (ብዛት)</th>
                  <th className="py-2.5 px-4">Unit Cost (የግዢ ዋጋ)</th>
                  <th className="py-2.5 px-4">Unit Price (መሸጫ)</th>
                  <th className="py-2.5 px-4 text-right">Total Valuation Cost (የግዢ ዋጋ ሀብት)</th>
                  <th className="py-2.5 px-4 text-right">Total Valuation Retail (የመሸጫ ገቢ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 font-medium text-stone-800">
                {inventoryReport.items.map((item: any) => (
                  <tr key={item.id} className="hover:bg-stone-50/60 transition">
                    <td className="py-2.5 px-4 font-bold text-stone-900">{item.name}</td>
                    <td className="py-2.5 px-4 font-mono text-stone-500 text-[11px]">{item.sku}</td>
                    <td className="py-2.5 px-4 text-stone-600">{item.categoryName}</td>
                    <td className="py-2.5 px-4 font-bold font-mono">
                      {item.currentQuantity} units
                      {item.isOutOfStock && <span className="ml-1 text-[10px] text-red-600 font-bold">(አልቋል)</span>}
                      {item.isLowStock && <span className="ml-1 text-[10px] text-amber-600 font-bold">(አነስተኛ)</span>}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-stone-600">{item.purchaseCost.toFixed(2)} ETB</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-stone-900">{item.sellingPrice.toFixed(2)} ETB</td>
                    <td className="py-2.5 px-4 font-mono text-right font-semibold text-stone-800">{item.totalValuationCost.toFixed(2)} ETB</td>
                    <td className="py-2.5 px-4 font-mono text-right font-bold text-emerald-800">{item.totalValuationRetail.toFixed(2)} ETB</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    ) : null}
    </div>
  );
};

