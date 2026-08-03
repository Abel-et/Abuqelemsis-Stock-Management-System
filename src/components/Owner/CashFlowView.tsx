import React, { useEffect, useState } from 'react';
import { ReportSummary } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import {
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  HelpCircle,
  Calendar,
  RefreshCw,
  Scale
} from 'lucide-react';

export const CashFlowView: React.FC = () => {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadSummary() {
      try {
        const data = await apiFetch<ReportSummary>('/reports/summary');
        setSummary(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load cash flow metrics.');
      } finally {
        setLoading(false);
      }
    }
    loadSummary();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-xs text-stone-500">Calculating financial cash flow...</div>;
  }

  if (error || !summary) {
    return <div className="p-6 bg-red-50 text-red-700 text-xs rounded-xl">{error || 'Failed to load data.'}</div>;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
        <h2 className="text-xl font-serif font-bold text-stone-900 flex items-center gap-2">
          <Scale className="w-5 h-5 text-amber-800" />
          Where Did The Money Go? (Cash Flow vs. Profit)
        </h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Clear financial breakdown separating <span className="font-semibold text-stone-800">Accounting Profit</span> (Sales revenue minus COGS & OpEx) from <span className="font-semibold text-stone-800">Actual Cash Movement</span> (Sales Cash In vs Supplier & Expense Cash Out).
        </p>
      </div>

      {/* Main Comparative Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Accounting Profit Engine */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              1. Accounting Profitability (P&L)
            </h3>
            <span className="text-[10px] bg-stone-100 font-mono text-stone-600 px-2 py-0.5 rounded font-semibold">
              Accrual COGS Model
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-600 font-medium">Sales Revenue</span>
              <span className="font-mono font-bold text-stone-900">+{summary.totalSalesRevenue.toFixed(2)} ETB</span>
            </div>

            <div className="flex justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-600 font-medium">Less: Cost of Goods Sold (COGS)</span>
              <span className="font-mono font-semibold text-stone-700">-{summary.cogsAmount.toFixed(2)} ETB</span>
            </div>

            <div className="flex justify-between py-2 bg-emerald-50/70 px-3 rounded-lg font-bold text-emerald-900">
              <span>Gross Profit ({summary.grossMarginPercent.toFixed(1)}% margin)</span>
              <span className="font-mono">{summary.grossProfit.toFixed(2)} ETB</span>
            </div>

            <div className="flex justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-600 font-medium">Less: Operating Expenses</span>
              <span className="font-mono font-semibold text-stone-700">-{summary.operatingExpenses.toFixed(2)} ETB</span>
            </div>

            <div className="flex justify-between py-3 bg-amber-100/80 px-3 rounded-lg font-bold text-amber-950 text-sm">
              <span>Net Accounting Profit</span>
              <span className="font-mono">{summary.netProfit.toFixed(2)} ETB</span>
            </div>
          </div>

          <div className="text-[11px] bg-stone-50 p-3 rounded-xl border border-stone-200 text-stone-600 space-y-1">
            <p className="font-semibold text-stone-800 flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-amber-700" />
              Why COGS matters:
            </p>
            <p>
              When you buy 1,000 ETB of stock, it is an inventory asset, not an immediate expense. Cost is only recognized as COGS when items are actually sold to customers.
            </p>
          </div>
        </div>

        {/* Cash Flow Engine */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-700" />
              2. Cash Flow (Money In vs Money Out)
            </h3>
            <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded font-semibold">
              Bank & Cash Register
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-600 font-medium flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                Cash Inflow (Sales Collected)
              </span>
              <span className="font-mono font-bold text-emerald-700">+{summary.cashInflow.toFixed(2)} ETB</span>
            </div>

            <div className="flex justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-600 font-medium flex items-center gap-1">
                <ArrowDownRight className="w-3.5 h-3.5 text-red-600" />
                Cash Outflow: Inventory Purchases Paid
              </span>
              <span className="font-mono font-semibold text-red-600">-{summary.totalPurchasesCost.toFixed(2)} ETB</span>
            </div>

            <div className="flex justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-600 font-medium flex items-center gap-1">
                <ArrowDownRight className="w-3.5 h-3.5 text-red-600" />
                Cash Outflow: Operating Expenses Paid
              </span>
              <span className="font-mono font-semibold text-red-600">-{summary.operatingExpenses.toFixed(2)} ETB</span>
            </div>

            <div className="flex justify-between py-2 bg-stone-100 px-3 rounded-lg font-bold text-stone-900">
              <span>Total Cash Outflows</span>
              <span className="font-mono">-{summary.cashOutflow.toFixed(2)} ETB</span>
            </div>

            <div
              className={`flex justify-between py-3 px-3 rounded-lg font-bold text-sm ${
                summary.netCashMovement >= 0
                  ? 'bg-emerald-100 text-emerald-950 border border-emerald-300'
                  : 'bg-red-100 text-red-950 border border-red-300'
              }`}
            >
              <span>Net Cash Movement</span>
              <span className="font-mono">
                {summary.netCashMovement >= 0 ? '+' : ''}{summary.netCashMovement.toFixed(2)} ETB
              </span>
            </div>
          </div>

          <div className="text-[11px] bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-900 space-y-1">
            <p className="font-semibold text-amber-950 flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-amber-700" />
              Understanding Net Cash Movement:
            </p>
            <p>
              If Net Cash is lower than Net Profit, it usually means money was invested into buying new inventory stock that is sitting on store shelves ready for future sales.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
