export type Role = 'OWNER' | 'CASHIER';

export interface User {
  id: string;
  username: string;
  name: string;
  email?: string;
  role: Role;
  active: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  icon?: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  categoryId: string;
  categoryName?: string;
  description?: string;
  purchaseCost: number; // Cost price per unit
  sellingPrice: number; // Selling price per unit
  currentQuantity: number;
  minStockLevel: number;
  supplierId?: string;
  supplierName?: string;
  imageUrl?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export type PurchaseStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface PurchaseItem {
  id: string;
  purchaseId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface Purchase {
  id: string;
  purchaseNumber: string;
  supplierId: string;
  supplierName: string;
  purchaseDate: string;
  status: PurchaseStatus;
  paymentMethod: string;
  invoiceNumber?: string;
  notes?: string;
  createdById: string;
  createdByName: string;
  approvedById?: string;
  approvedByName?: string;
  approvedAt?: string;
  totalCost: number;
  items: PurchaseItem[];
}

export type MovementType =
  | 'PURCHASE_APPROVED'
  | 'SALE'
  | 'REFUND'
  | 'STOCK_ADJUSTMENT'
  | 'DAMAGED'
  | 'LOST'
  | 'CORRECTION';

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  type: MovementType;
  quantityChange: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  referenceId?: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export type SaleStatus = 'COMPLETED' | 'VOIDED' | 'REFUNDED';

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitSellingPrice: number;
  unitPurchaseCost?: number;
  totalSellingPrice: number;
  totalPurchaseCost?: number;
}

export interface Sale {
  id: string;
  saleNumber: string;
  saleDate: string;
  cashierId: string;
  cashierName: string;
  subtotal: number;
  discount: number;
  totalAmount: number;
  cogsAmount?: number;
  grossProfit?: number;
  paymentMethod: string;
  paymentReference?: string;
  status: SaleStatus;
  notes?: string;
  items: SaleItem[];
}

export interface ExpenseCategory {
  id: string;
  name: string;
  description?: string;
}

export interface Expense {
  id: string;
  expenseNumber: string;
  categoryId: string;
  categoryName?: string;
  amount: number;
  expenseDate: string;
  paymentMethod: string;
  description: string;
  receiptRef?: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: Role;
  action: string;
  entity: string;
  entityId: string;
  previousValue?: string;
  newValue?: string;
  details?: string;
  timestamp: string;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  currencySymbol: string;
  defaultMinStock: number;
  paymentMethods: string[];
  receiptHeader: string;
  receiptFooter: string;
}

export interface DashboardMetrics {
  todaySales: number;
  todayProductsSold: number;
  todayGrossProfit: number;
  todayExpenses: number;
  todayNetProfit: number;
  lowStockCount: number;
  outOfStockCount: number;
  pendingPurchasesCount: number;
  recentSales: Sale[];
  recentExpenses: Expense[];
  topProducts: {
    productId: string;
    productName: string;
    unitsSold: number;
    revenue: number;
    grossProfit: number;
  }[];
}

export interface ReportSummary {
  period: string;
  startDate: string;
  endDate: string;
  selectedAccount?: string;
  totalSalesRevenue: number;
  totalUnitsSold: number;
  cogsAmount: number;
  grossProfit: number;
  grossMarginPercent: number;
  operatingExpenses: number;
  netProfit: number;
  netMarginPercent: number;
  totalPurchasesCost: number;
  cashInflow: number;
  cashOutflow: number;
  netCashMovement: number;
  accountIncome?: {
    paymentMethod: string;
    amount: number;
    count: number;
  }[];
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  tin?: string;
  loyaltyNumber?: string;
  notes?: string;
  balance: number;
  active: boolean;
  createdAt: string;
}

export interface CustomerPayment {
  id: string;
  customerId: string;
  saleId?: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  reference?: string;
  notes?: string;
  createdById: string;
  createdAt: string;
}

export interface SalesReturnItem {
  id: string;
  returnId: string;
  saleItemId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  totalRefund: number;
}

export interface SalesReturn {
  id: string;
  returnNumber: string;
  saleId: string;
  receiptNumber: string;
  customerId?: string;
  cashierId: string;
  cashierName: string;
  totalRefundAmount: number;
  refundMethod: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedById?: string;
  approvedByName?: string;
  createdAt: string;
  items: SalesReturnItem[];
}

export interface PurchaseReturnItem {
  id: string;
  returnId: string;
  purchaseItemId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  totalCredit: number;
}

export interface PurchaseReturn {
  id: string;
  returnNumber: string;
  purchaseId: string;
  supplierId: string;
  supplierName: string;
  totalCreditAmount: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedById?: string;
  approvedByName?: string;
  createdAt: string;
  items: PurchaseReturnItem[];
}

export interface SupplierPayment {
  id: string;
  supplierId: string;
  purchaseId?: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  reference?: string;
  notes?: string;
  createdById: string;
  createdAt: string;
}

export interface Account {
  id: string;
  code: string;
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  category: string;
  balance: number;
  description?: string;
  active: boolean;
}

export interface JournalLineItem {
  id: string;
  entryId: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  description?: string;
}

export interface JournalEntry {
  id: string;
  entryNumber: string;
  entryDate: string;
  description: string;
  referenceType?: string;
  referenceId?: string;
  createdById: string;
  status: string;
  createdAt: string;
  items: JournalLineItem[];
}

export interface Tax {
  id: string;
  name: string;
  code: string;
  ratePercent: number;
  isInclusive: boolean;
  active: boolean;
}

export interface Shift {
  id: string;
  shiftNumber: string;
  cashierId: string;
  cashierName: string;
  startTime: string;
  endTime?: string;
  openingCash: number;
  closingCashActual?: number;
  closingCashExpected?: number;
  variance?: number;
  status: 'OPEN' | 'CLOSED';
  approvedById?: string;
  approvedByName?: string;
  notes?: string;
}

export interface EndOfDayReport {
  id: string;
  reportDate: string;
  totalSales: number;
  totalReturns: number;
  totalExpenses: number;
  netRevenue: number;
  cashReconciliation: number;
  bankReconciliation: number;
  telebirrReconciliation: number;
  status: string;
  generatedById: string;
  generatedAt: string;
}

export interface FiscalPeriod {
  id: string;
  periodName: string;
  startDate: string;
  endDate: string;
  status: 'OPEN' | 'CLOSED';
  closedAt?: string;
  closedById?: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  address?: string;
  phone?: string;
  isMain: boolean;
  active: boolean;
}

export interface StockTransferItem {
  id: string;
  transferId: string;
  productId: string;
  quantity: number;
}

export interface StockTransfer {
  id: string;
  transferNumber: string;
  sourceBranchId: string;
  targetBranchId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdById: string;
  approvedById?: string;
  notes?: string;
  createdAt: string;
  items: StockTransferItem[];
}

export interface StockCountItem {
  id: string;
  countId: string;
  productId: string;
  productName: string;
  expectedQty: number;
  countedQty: number;
  variance: number;
  unitCost: number;
  totalVarianceCost: number;
}

export interface StockCount {
  id: string;
  countNumber: string;
  branchId: string;
  status: 'DRAFT' | 'COMPLETED' | 'APPROVED';
  createdById: string;
  approvedById?: string;
  countDate: string;
  notes?: string;
  items: StockCountItem[];
}

export interface Approval {
  id: string;
  workflowType: string;
  entityId: string;
  entityType: string;
  requestedById: string;
  requestedByName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedById?: string;
  approvedByName?: string;
  comments?: string;
  createdAt: string;
  resolvedAt?: string;
}
