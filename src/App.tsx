import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { LanguageProvider } from './context/LanguageContext';
import { LoginModal } from './components/LoginModal';
import { Header } from './components/Header';
import { BottomNav } from './components/Navigation/BottomNav';
import { DashboardView } from './components/Owner/DashboardView';
import { ProductManagement } from './components/Owner/ProductManagement';
import { PurchaseManagement } from './components/Owner/PurchaseManagement';
import { ExpenseTracker } from './components/Owner/ExpenseTracker';
import { CashFlowView } from './components/Owner/CashFlowView';
import { ReportsView } from './components/Owner/ReportsView';
import { AuditLogView } from './components/Owner/AuditLogView';
import { SettingsAndUsers } from './components/Owner/SettingsAndUsers';
import { PosTerminal } from './components/POS/PosTerminal';
import { CashierSalesView } from './components/POS/CashierSalesView';

const MainAppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('pos');

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f5f0] flex items-center justify-center font-sans">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-3 border-[#5a5a40] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-[#5a5a40] font-medium">Loading store system...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginModal />;
  }

  return (
    <div className="min-h-screen bg-[#f5f5f0] font-sans text-[#2d2d2d] flex flex-col pb-12">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6">
        {user.role === 'CASHIER' ? (
          <>
            {activeTab === 'my-sales' ? (
              <CashierSalesView onGoToPos={() => setActiveTab('pos')} />
            ) : (
              <PosTerminal />
            )}
          </>
        ) : (
          <>
            {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
            {activeTab === 'pos' && <PosTerminal />}
            {activeTab === 'my-sales' && <CashierSalesView onGoToPos={() => setActiveTab('pos')} />}
            {activeTab === 'products' && <ProductManagement />}
            {activeTab === 'purchases' && <PurchaseManagement />}
            {activeTab === 'expenses' && <ExpenseTracker />}
            {activeTab === 'cashflow' && <CashFlowView />}
            {activeTab === 'reports' && <ReportsView />}
            {activeTab === 'audit' && <AuditLogView />}
            {activeTab === 'settings' && <SettingsAndUsers />}
          </>
        )}
      </main>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <LanguageProvider>
        <AuthProvider>
          <MainAppContent />
        </AuthProvider>
      </LanguageProvider>
    </ToastProvider>
  );
}
