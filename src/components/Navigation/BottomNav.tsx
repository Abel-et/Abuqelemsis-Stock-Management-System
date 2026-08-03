import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  Home,
  Package,
  Receipt,
  BarChart3,
  Grid,
  Truck,
  DollarSign,
  TrendingUp,
  ShieldAlert,
  Settings,
  LogOut,
  ShoppingCart
} from 'lucide-react';
import { BottomSheet } from '../ui/BottomSheet';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, setActiveTab }) => {
  const { isOwner, logout } = useAuth();
  const { language, t } = useLanguage();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  // Cashiers only operate in POS or shift history
  if (!isOwner) {
    return (
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#2d2d25] border-t border-[#424238] shadow-lg px-2 py-1 flex justify-around items-center">
        <button
          onClick={() => setActiveTab('pos')}
          className={`flex flex-col items-center py-1.5 px-4 rounded-xl text-[11px] font-medium transition ${
            activeTab === 'pos'
              ? 'text-amber-300 font-bold bg-[#3d3d33]'
              : 'text-[#a3a395] hover:text-white'
          }`}
        >
          <ShoppingCart className="w-5 h-5 mb-0.5" />
          <span>{t('nav.pos')}</span>
        </button>

        <button
          onClick={() => setActiveTab('my-sales')}
          className={`flex flex-col items-center py-1.5 px-4 rounded-xl text-[11px] font-medium transition ${
            activeTab === 'my-sales'
              ? 'text-amber-300 font-bold bg-[#3d3d33]'
              : 'text-[#a3a395] hover:text-white'
          }`}
        >
          <Receipt className="w-5 h-5 mb-0.5" />
          <span>{language === 'am' ? 'የእኔ ሽያጮች' : 'My Sales'}</span>
        </button>
      </nav>
    );
  }

  const navigateTo = (tab: string) => {
    setActiveTab(tab);
    setIsMoreOpen(false);
  };

  const isMoreActive = [
    'purchases',
    'expenses',
    'cashflow',
    'audit',
    'settings'
  ].includes(activeTab);

  return (
    <>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#2d2d25] border-t border-[#424238] shadow-lg px-2 py-1.5 flex justify-around items-center">
        {/* Home / Dashboard */}
        <button
          onClick={() => navigateTo('dashboard')}
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[10px] font-semibold transition ${
            activeTab === 'dashboard'
              ? 'text-amber-300 font-bold bg-[#3d3d33]'
              : 'text-[#a3a395] hover:text-white'
          }`}
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span>{language === 'am' ? 'ዋና ገጽ' : 'Home'}</span>
        </button>

        {/* Products */}
        <button
          onClick={() => navigateTo('products')}
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[10px] font-semibold transition ${
            activeTab === 'products'
              ? 'text-amber-300 font-bold bg-[#3d3d33]'
              : 'text-[#a3a395] hover:text-white'
          }`}
        >
          <Package className="w-5 h-5 mb-0.5" />
          <span>{language === 'am' ? 'ዕቃዎች' : 'Products'}</span>
        </button>

        {/* Sales / POS */}
        <button
          onClick={() => navigateTo('pos')}
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[10px] font-semibold transition ${
            activeTab === 'pos'
              ? 'text-amber-300 font-bold bg-[#3d3d33]'
              : 'text-[#a3a395] hover:text-white'
          }`}
        >
          <Receipt className="w-5 h-5 mb-0.5" />
          <span>{language === 'am' ? 'ሽያጭ' : 'Sales'}</span>
        </button>

        {/* Reports */}
        <button
          onClick={() => navigateTo('reports')}
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[10px] font-semibold transition ${
            activeTab === 'reports'
              ? 'text-amber-300 font-bold bg-[#3d3d33]'
              : 'text-[#a3a395] hover:text-white'
          }`}
        >
          <BarChart3 className="w-5 h-5 mb-0.5" />
          <span>{language === 'am' ? 'ሪፖርት' : 'Reports'}</span>
        </button>

        {/* More */}
        <button
          onClick={() => setIsMoreOpen(true)}
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[10px] font-semibold transition ${
            isMoreActive || isMoreOpen
              ? 'text-amber-300 font-bold bg-[#3d3d33]'
              : 'text-[#a3a395] hover:text-white'
          }`}
        >
          <Grid className="w-5 h-5 mb-0.5" />
          <span>{language === 'am' ? 'ተጨማሪ' : 'More'}</span>
        </button>
      </nav>

      {/* More Menu Bottom Sheet */}
      <BottomSheet isOpen={isMoreOpen} onClose={() => setIsMoreOpen(false)} title={language === 'am' ? 'የሱቅ አስተዳደር ማውጫ' : 'Owner Business Menu'}>
        <div className="grid grid-cols-2 gap-3 py-2">
          <button
            onClick={() => navigateTo('purchases')}
            className="p-3.5 rounded-2xl border border-[#e2e2d8] bg-[#f5f5f0] hover:bg-[#e8e8df] text-left flex flex-col items-start gap-2 transition"
          >
            <div className="p-2 rounded-xl bg-[#5d1123] text-white">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#2d2d2d]">{t('nav.purchases')}</div>
              <div className="text-[10px] text-[#7a7a6a]">{language === 'am' ? 'የግዢ ትዕዛዞች እና ማረጋገጫ' : 'Stock orders & approval'}</div>
            </div>
          </button>

          <button
            onClick={() => navigateTo('expenses')}
            className="p-3.5 rounded-2xl border border-[#e2e2d8] bg-[#f5f5f0] hover:bg-[#e8e8df] text-left flex flex-col items-start gap-2 transition"
          >
            <div className="p-2 rounded-xl bg-[#5d1123] text-white">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#2d2d2d]">{t('nav.expenses')}</div>
              <div className="text-[10px] text-[#7a7a6a]">{language === 'am' ? 'የሥራ ማስኬጃ ወጪዎች መዝገብ' : 'Track operational costs'}</div>
            </div>
          </button>

          <button
            onClick={() => navigateTo('cashflow')}
            className="p-3.5 rounded-2xl border border-[#e2e2d8] bg-[#f5f5f0] hover:bg-[#e8e8df] text-left flex flex-col items-start gap-2 transition"
          >
            <div className="p-2 rounded-xl bg-[#5d1123] text-white">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#2d2d2d]">{language === 'am' ? 'የገንዘብ እንቅስቃሴ' : 'Money Flow'}</div>
              <div className="text-[10px] text-[#7a7a6a]">{language === 'am' ? 'ገቢ እና ወጪ ጥሬ ገንዘብ' : 'Cash in vs cash out'}</div>
            </div>
          </button>

          <button
            onClick={() => navigateTo('audit')}
            className="p-3.5 rounded-2xl border border-[#e2e2d8] bg-[#f5f5f0] hover:bg-[#e8e8df] text-left flex flex-col items-start gap-2 transition"
          >
            <div className="p-2 rounded-xl bg-[#5d1123] text-white">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#2d2d2d]">{t('nav.audit')}</div>
              <div className="text-[10px] text-[#7a7a6a]">{language === 'am' ? 'የደህንነት እና የድርጊት ታሪክ' : 'Security & change history'}</div>
            </div>
          </button>

          <button
            onClick={() => navigateTo('settings')}
            className="p-3.5 rounded-2xl border border-[#e2e2d8] bg-[#f5f5f0] hover:bg-[#e8e8df] text-left flex flex-col items-start gap-2 transition col-span-2"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-[#5d1123] text-white">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#2d2d2d]">{t('nav.settings')}</div>
                <div className="text-[10px] text-[#7a7a6a]">{language === 'am' ? 'የተጠቃሚዎች አካውንት፣ ደረሰኝ እና የሱቅ መረጃ' : 'Manage staff accounts, receipts & shop info'}</div>
              </div>
            </div>
          </button>
        </div>

        <div className="pt-4 mt-2 border-t border-[#e2e2d8]">
          <button
            onClick={() => {
              setIsMoreOpen(false);
              logout();
            }}
            className="w-full bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-4 h-4" />
            {language === 'am' ? 'ከባለቤት መለያ ውጣ' : 'Sign Out of Owner Account'}
          </button>
        </div>
      </BottomSheet>
    </>
  );
};

