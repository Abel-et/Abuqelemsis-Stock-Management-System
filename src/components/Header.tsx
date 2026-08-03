import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AbuqelemsisLogo } from './AbuqelemsisLogo';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Truck,
  Receipt,
  TrendingUp,
  BarChart3,
  ShieldAlert,
  Settings,
  LogOut,
  UserCheck,
  History,
  Globe
} from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab }) => {
  const { user, logout, isOwner } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();

  return (
    <header className="bg-[#2a1b18] text-[#f5f5f0] border-b border-[#4d2d27] sticky top-0 z-40 shadow-sm">
      {/* Top Banner Bar */}
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
        {/* Logo & Brand Name */}
        <AbuqelemsisLogo variant="header" />

        {/* Language Toggle, User Info & Role Badge */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Switcher Pill */}
          <button
            onClick={toggleLanguage}
            title={t('ui.language')}
            className="flex items-center gap-1.5 bg-[#42221b] hover:bg-[#522b22] text-amber-200 hover:text-white px-2.5 py-1.5 rounded-xl text-xs font-bold border border-[#6b352b] transition shadow-2xs"
          >
            <Globe className="w-3.5 h-3.5 text-amber-300" />
            <span className="font-serif tracking-wide">{language === 'am' ? 'አማርኛ' : 'English'}</span>
          </button>

          <div className="text-right hidden sm:block">
            <div className="text-xs font-semibold text-[#fcfcfb] flex items-center justify-end gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-amber-400" />
              {user?.name}
            </div>
            <div className="text-[10px] text-[#c2a39b]">
              {t('audit.user')}:{' '}
              <span
                className={`font-bold uppercase ${
                  isOwner ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {isOwner ? t('role.owner') : t('role.cashier')}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            title={t('auth.logout')}
            className="flex items-center gap-1.5 bg-[#42221b] hover:bg-[#522b22] text-[#f5f5f0] hover:text-white px-3 py-1.5 rounded-xl text-xs font-medium border border-[#6b352b] transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('auth.logout')}</span>
          </button>
        </div>
      </div>

      {/* Desktop Navigation Tabs */}
      <div className="hidden md:block border-t border-[#4d2d27] bg-[#1d1210]">
        <div className="max-w-7xl mx-auto px-4 overflow-x-auto no-scrollbar">
          <nav className="flex items-center space-x-1 py-1.5">
            {isOwner ? (
              <>
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === 'dashboard'
                      ? 'bg-[#5d1123] text-amber-200 border border-[#7d1830] shadow-2xs font-bold'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  {t('nav.dashboard')}
                </button>

                <button
                  onClick={() => setActiveTab('products')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === 'products'
                      ? 'bg-[#5d1123] text-amber-200 border border-[#7d1830] shadow-2xs font-bold'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  {t('nav.products')}
                </button>

                <button
                  onClick={() => setActiveTab('pos')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === 'pos'
                      ? 'bg-[#5d1123] text-amber-200 border border-[#7d1830] shadow-2xs font-bold'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <ShoppingCart className="w-3.5 h-3.5 text-amber-300" />
                  {t('nav.pos')}
                </button>

                <button
                  onClick={() => setActiveTab('purchases')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === 'purchases'
                      ? 'bg-[#5d1123] text-amber-200 border border-[#7d1830] shadow-2xs font-bold'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" />
                  {t('nav.purchases')}
                </button>

                <button
                  onClick={() => setActiveTab('expenses')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === 'expenses'
                      ? 'bg-[#5d1123] text-amber-200 border border-[#7d1830] shadow-2xs font-bold'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  {t('nav.expenses')}
                </button>

                <button
                  onClick={() => setActiveTab('cashflow')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === 'cashflow'
                      ? 'bg-[#5d1123] text-amber-200 border border-[#7d1830] shadow-2xs font-bold'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  {language === 'am' ? 'የገንዘብ እንቅስቃሴ' : 'Cash Flow'}
                </button>

                <button
                  onClick={() => setActiveTab('reports')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === 'reports'
                      ? 'bg-[#5d1123] text-amber-200 border border-[#7d1830] shadow-2xs font-bold'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  {t('nav.reports')}
                </button>

                <button
                  onClick={() => setActiveTab('audit')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === 'audit'
                      ? 'bg-[#5d1123] text-amber-200 border border-[#7d1830] shadow-2xs font-bold'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  {t('nav.audit')}
                </button>

                <button
                  onClick={() => setActiveTab('settings')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === 'settings'
                      ? 'bg-[#5d1123] text-amber-200 border border-[#7d1830] shadow-2xs font-bold'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  {t('nav.settings')}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setActiveTab('pos')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                    activeTab === 'pos'
                      ? 'bg-[#5d1123] text-white shadow-2xs'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <ShoppingCart className="w-4 h-4 text-amber-300" />
                  {t('nav.pos')}
                </button>

                <button
                  onClick={() => setActiveTab('my-sales')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                    activeTab === 'my-sales'
                      ? 'bg-[#5d1123] text-white shadow-2xs'
                      : 'text-[#e2d2ce] hover:bg-[#381f1b] hover:text-white'
                  }`}
                >
                  <History className="w-4 h-4" />
                  {language === 'am' ? 'የእኔ ፈረቃ ሽያጭ' : 'My Shift Sales'}
                </button>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
};
