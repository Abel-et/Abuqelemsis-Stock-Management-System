import React, { useEffect, useState, useRef } from 'react';
import { Product, Category, Sale, ShopSettings } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { formatCurrency } from '../../lib/formatters';
import { getResponsiveImageUrl } from '../../lib/imageUtils';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../ui/Toast';
import { useLanguage } from '../../context/LanguageContext';
import { BottomSheet } from '../ui/BottomSheet';
import { AbuqelemsisLogo } from '../AbuqelemsisLogo';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  Barcode,
  X,
  CreditCard,
  DollarSign,
  Smartphone,
  Building,
  Sparkles,
  AlertCircle,
  Cross,
  ArrowRight
} from 'lucide-react';

interface CartItem {
  productId: string;
  productName: string;
  sellingPrice: number;
  quantity: number;
  maxAvailable: number;
  imageUrl?: string;
}

export const PosTerminal: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { language, t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Mobile Cart Drawer Sheet
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [discount, setDiscount] = useState('0');
  const [cashTendered, setCashTendered] = useState('');

  // Completed sale for printable receipt
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const loadCatalog = async () => {
    setLoading(true);
    try {
      const [prods, cats, sets] = await Promise.all([
        apiFetch<Product[]>('/products'),
        apiFetch<Category[]>('/categories'),
        apiFetch<ShopSettings>('/settings')
      ]);
      setProducts(prods.filter(p => p.status === 'ACTIVE'));
      setCategories(cats);
      setSettings(sets);
    } catch (err: any) {
      showToast(err.message || 'Failed to load POS catalog', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  // Keyboard shortcut listener (F2 focuses search)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Barcode Scanner auto-add handler on Enter
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    const matched = products.find(
      p =>
        p.barcode.toLowerCase() === searchTerm.trim().toLowerCase() ||
        p.sku.toLowerCase() === searchTerm.trim().toLowerCase()
    );

    if (matched) {
      addToCart(matched);
      setSearchTerm('');
    } else {
      showToast(
        language === 'am'
          ? `የባርኮድ ቁጥር "${searchTerm}" ያለው ዕቃ አልተገኘም`
          : `No product matching barcode "${searchTerm}"`,
        'error'
      );
    }
  };

  const addToCart = (product: Product) => {
    if (product.currentQuantity <= 0) {
      showToast(
        language === 'am'
          ? `"${product.name}" በስቶክ ውስጥ አልቀዋል`
          : `"${product.name}" is currently out of stock`,
        'error'
      );
      return;
    }

    const existingIndex = cart.findIndex(ci => ci.productId === product.id);

    if (existingIndex >= 0) {
      const currentQty = cart[existingIndex].quantity;
      if (currentQty >= product.currentQuantity) {
        showToast(
          language === 'am'
            ? `ከ${product.currentQuantity} በላይ መጨመር አይቻልም`
            : `Cannot add more "${product.name}". Max available stock is ${product.currentQuantity}`,
          'error'
        );
        return;
      }
      const updatedCart = [...cart];
      updatedCart[existingIndex].quantity += 1;
      setCart(updatedCart);
      showToast(
        language === 'am'
          ? `+1 "${product.name}" ወደ ቅርጫት ተጨምሯል ✓`
          : `Added +1 "${product.name}" to cart ✓`,
        'info'
      );
    } else {
      setCart([
        ...cart,
        {
          productId: product.id,
          productName: product.name,
          sellingPrice: product.sellingPrice,
          quantity: 1,
          maxAvailable: product.currentQuantity,
          imageUrl: product.imageUrl
        }
      ]);
      showToast(
        language === 'am'
          ? `"${product.name}" ወደ ቅርጫት ተጨምሯል ✓`
          : `Added "${product.name}" to cart ✓`,
        'info'
      );
    }
  };

  const updateQuantity = (productId: string, newQty: number) => {
    const existing = cart.find(ci => ci.productId === productId);
    if (!existing) return;

    if (newQty <= 0) {
      setCart(cart.filter(ci => ci.productId !== productId));
      return;
    }

    if (newQty > existing.maxAvailable) {
      showToast(`Cannot set quantity above available stock (${existing.maxAvailable})`, 'error');
      return;
    }

    setCart(cart.map(ci => (ci.productId === productId ? { ...ci, quantity: newQty } : ci)));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(ci => ci.productId !== productId));
  };

  // Financial calculations
  const subtotal = cart.reduce((acc, item) => acc + item.sellingPrice * item.quantity, 0);
  const discountVal = Math.max(0, parseFloat(discount) || 0);
  const totalAmount = Math.max(0, subtotal - discountVal);
  const cashVal = parseFloat(cashTendered) || 0;
  const changeDue = Math.max(0, cashVal - totalAmount);

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      showToast('Shopping cart is empty', 'error');
      return;
    }

    setSubmitting(true);

    try {
      const result = await apiFetch<Sale>('/sales', {
        method: 'POST',
        body: JSON.stringify({
          items: cart,
          paymentMethod,
          paymentReference,
          discount: discountVal
        })
      });

      setCompletedSale(result);
      setIsMobileCartOpen(false);
      setCart([]);
      setDiscount('0');
      setCashTendered('');
      setPaymentReference('');
      showToast(`Sale #${result.saleNumber} completed successfully ✓`, 'success');
      await loadCatalog();
    } catch (err: any) {
      showToast(err.message || 'Failed to complete sale transaction', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered products list
  const filteredProducts = products.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.barcode.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCat = selectedCategory === 'ALL' || p.categoryId === selectedCategory;

    return matchesSearch && matchesCat;
  });

  const cartItemCount = cart.reduce((a, c) => a + c.quantity, 0);

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col md:flex-row gap-4 pb-16 md:pb-4 overflow-hidden relative">
      {/* Left Area: Product Touch Grid & Search */}
      <div className="flex-1 flex flex-col bg-[#fcfcfb] rounded-3xl border border-[#e2e2d8] shadow-xs overflow-hidden">
        {/* Search & Category Header */}
        <div className="p-3.5 border-b border-[#e2e2d8] bg-[#f5f5f0] space-y-2.5">
          <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-[#a3a395]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search product or scan barcode (F2)..."
                className="w-full text-xs pl-10 pr-9 py-2.5 border border-[#e2e2d8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5a5a40] bg-[#fcfcfb] text-[#2d2d2d] font-bold shadow-2xs"
              />
              <Barcode className="w-4 h-4 absolute right-3.5 top-3 text-[#a3a395]" />
            </div>
          </form>

          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`text-xs px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap ${
                selectedCategory === 'ALL'
                  ? 'bg-[#5a5a40] text-white'
                  : 'bg-[#fcfcfb] text-[#5a5a40] hover:bg-[#e8e8df] border border-[#e2e2d8]'
              }`}
            >
              All Products
            </button>
            {categories.map(c => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`text-xs px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap ${
                  selectedCategory === c.id
                    ? 'bg-[#5a5a40] text-white'
                    : 'bg-[#fcfcfb] text-[#5a5a40] hover:bg-[#e8e8df] border border-[#e2e2d8]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 p-3.5 overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-xs text-[#7a7a6a]">Loading catalog...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-12 text-center text-[#a3a395] text-xs">No matching products found.</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredProducts.map(p => {
                const isOut = p.currentQuantity === 0;

                return (
                  <button
                    key={p.id}
                    disabled={isOut}
                    onClick={() => addToCart(p)}
                    className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition group relative overflow-hidden active:scale-95 ${
                      isOut
                        ? 'bg-[#f5f5f0] border-[#e2e2d8] opacity-60 cursor-not-allowed'
                        : 'bg-[#fcfcfb] border-[#e2e2d8] hover:border-[#5a5a40] hover:shadow-md'
                    }`}
                  >
                    <div className="space-y-2">
                      <img
                        src={getResponsiveImageUrl(p.imageUrl, 'card', p.name)}
                        alt={p.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-24 object-cover rounded-xl border border-[#e2e2d8] bg-[#f5f5f0]"
                      />
                      <div className="font-serif font-bold text-[#2d2d2d] text-xs line-clamp-2 leading-tight">
                        {p.name}
                      </div>
                    </div>

                    <div className="mt-2 pt-2 border-t border-[#e2e2d8] flex items-center justify-between">
                      <span className="font-mono font-bold text-[#2d2d2d] text-xs">
                        {p.sellingPrice.toFixed(2)} ETB
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                          isOut
                            ? 'bg-red-100 text-red-800'
                            : p.currentQuantity <= p.minStockLevel
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-[#f5f5f0] text-[#5a5a40]'
                        }`}
                      >
                        {isOut ? 'OUT' : `${p.currentQuantity} in stock`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Area: Desktop Cart Panel (Hidden on mobile) */}
      <div className="hidden md:flex w-96 flex-col bg-[#fcfcfb] rounded-3xl border border-[#e2e2d8] shadow-xs overflow-hidden">
        {/* Cart Header */}
        <div className="p-3.5 border-b border-[#424238] bg-[#2d2d25] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-amber-300" />
            <h3 className="font-serif font-bold text-sm text-[#fcfcfb]">Sale Cart</h3>
          </div>
          <span className="bg-[#5a5a40] text-white text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border border-[#7a7a6a]">
            {cartItemCount} Items
          </span>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 p-3 overflow-y-auto divide-y divide-[#e2e2d8]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#a3a395] space-y-2">
              <ShoppingCart className="w-10 h-10 text-[#a3a395] stroke-1" />
              <p className="text-xs font-bold text-[#5a5a40]">Cart is empty</p>
              <p className="text-[11px] text-[#7a7a6a]">Tap items on the left to start sale.</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.productId} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex-1 pr-2">
                  <div className="font-bold text-[#2d2d2d] leading-tight">{item.productName}</div>
                  <div className="text-[11px] text-[#5a5a40] font-mono mt-0.5">
                    {item.sellingPrice.toFixed(2)} x {item.quantity} ={' '}
                    <span className="font-bold text-[#2d2d2d]">{(item.sellingPrice * item.quantity).toFixed(2)} ETB</span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    className="w-6 h-6 rounded-lg bg-[#f5f5f0] text-[#2d2d2d] font-bold flex items-center justify-center border border-[#e2e2d8]"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-mono font-bold w-5 text-center text-[#2d2d2d]">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    className="w-6 h-6 rounded-lg bg-[#f5f5f0] text-[#2d2d2d] font-bold flex items-center justify-center border border-[#e2e2d8]"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => removeFromCart(item.productId)}
                    className="text-[#a3a395] hover:text-red-600 p-1 ml-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Payment & Totals */}
        <div className="p-3.5 bg-[#f5f5f0] border-t border-[#e2e2d8] space-y-3">
          <div>
            <label className="block text-[10px] font-bold text-[#5a5a40] uppercase mb-1">Payment Method</label>
            <div className="flex flex-wrap gap-1">
              {(settings?.paymentMethods || ['Cash', 'Telebirr', 'Bank Transfer', 'Card']).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`text-[11px] px-3 py-1.5 rounded-lg font-bold border transition ${
                    paymentMethod === m
                      ? 'bg-[#5a5a40] border-[#5a5a40] text-white shadow-2xs'
                      : 'bg-[#fcfcfb] border-[#e2e2d8] text-[#5a5a40]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === 'Cash' && cart.length > 0 && (
            <div className="space-y-1.5 bg-[#fcfcfb] p-2 rounded-xl border border-[#e2e2d8]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#5a5a40] font-medium">Cash Tendered (ETB)</span>
                <input
                  type="number"
                  step="0.01"
                  value={cashTendered}
                  onChange={e => setCashTendered(e.target.value)}
                  placeholder="0.00"
                  className="w-24 text-right font-mono font-bold p-1 border border-[#e2e2d8] rounded text-xs bg-[#f5f5f0]"
                />
              </div>
              <div className="flex justify-between text-[11px] font-bold">
                <span className="text-[#7a7a6a]">Change Due:</span>
                <span className="font-mono text-emerald-800 text-xs">{changeDue.toFixed(2)} ETB</span>
              </div>
              <div className="flex gap-1 pt-1">
                {[10, 20, 50, 100].map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCashTendered(String(amt))}
                    className="flex-1 text-[10px] bg-[#f5f5f0] font-mono font-bold py-1 rounded text-[#2d2d2d] border border-[#e2e2d8]"
                  >
                    {amt} ETB
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCashTendered(totalAmount.toFixed(2))}
                  className="flex-1 text-[10px] bg-[#5a5a40] font-bold py-1 rounded text-white"
                >
                  Exact
                </button>
              </div>
            </div>
          )}

          <div className="space-y-1 text-xs pt-1 border-t border-[#e2e2d8]">
            <div className="flex justify-between text-[#2d2d2d] font-bold text-base pt-1">
              <span>Total Payable</span>
              <span className="font-mono text-[#5a5a40]">{totalAmount.toFixed(2)} ETB</span>
            </div>
          </div>

          <button
            onClick={handleCompleteSale}
            disabled={submitting || cart.length === 0}
            className="w-full bg-[#5a5a40] hover:bg-[#4a4a33] text-white text-sm font-bold py-3 rounded-2xl shadow-xs transition duration-150 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <CheckCircle2 className="w-5 h-5 text-amber-300" />
            {submitting ? 'Processing...' : `Complete Sale (${totalAmount.toFixed(2)} ETB)`}
          </button>
        </div>
      </div>

      {/* MOBILE FLOATING CART CHECKOUT BAR */}
      <div className="md:hidden fixed bottom-14 left-0 right-0 p-3 bg-[#2d2d25] border-t border-[#424238] z-30 shadow-2xl flex items-center justify-between">
        <div className="text-white">
          <span className="text-[10px] text-[#a3a395] font-bold uppercase block">
            {cartItemCount} Items in Cart
          </span>
          <span className="text-base font-mono font-bold text-amber-300">
            {totalAmount.toFixed(2)} ETB
          </span>
        </div>
        <button
          onClick={() => setIsMobileCartOpen(true)}
          disabled={cart.length === 0}
          className="bg-[#5a5a40] hover:bg-[#4a4a33] text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm disabled:opacity-50"
        >
          View Cart & Checkout <ArrowRight className="w-4 h-4 text-amber-300" />
        </button>
      </div>

      {/* MOBILE CART BOTTOM SHEET */}
      <BottomSheet isOpen={isMobileCartOpen} onClose={() => setIsMobileCartOpen(false)} title="Sale Cart & Checkout">
        <div className="space-y-4">
          <div className="divide-y divide-[#e2e2d8] max-h-48 overflow-y-auto pr-1">
            {cart.map(item => (
              <div key={item.productId} className="py-2 flex justify-between items-center text-xs">
                <div>
                  <div className="font-bold text-[#2d2d2d]">{item.productName}</div>
                  <div className="text-[11px] font-mono text-[#5a5a40]">{item.sellingPrice.toFixed(2)} ETB x {item.quantity}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => updateQuantity(item.productId, item.quantity - 1)} className="w-6 h-6 bg-[#f5f5f0] border rounded font-bold text-xs">-</button>
                  <span className="w-5 text-center font-bold font-mono text-xs">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.productId, item.quantity + 1)} className="w-6 h-6 bg-[#f5f5f0] border rounded font-bold text-xs">+</button>
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#5a5a40] uppercase mb-1">Payment Method</label>
            <div className="flex flex-wrap gap-1">
              {(settings?.paymentMethods || ['Cash', 'Telebirr', 'Bank Transfer', 'Card']).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`text-xs px-3 py-2 rounded-xl font-bold border transition ${
                    paymentMethod === m ? 'bg-[#5a5a40] text-white' : 'bg-[#f5f5f0] text-[#5a5a40]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[#e2e2d8] flex justify-between items-center text-sm font-bold text-[#2d2d2d]">
            <span>Total Payable:</span>
            <span className="font-mono text-lg text-[#5a5a40]">{totalAmount.toFixed(2)} ETB</span>
          </div>

          <button
            onClick={handleCompleteSale}
            disabled={submitting || cart.length === 0}
            className="w-full bg-[#5a5a40] text-white py-3 rounded-xl font-bold text-sm shadow-xs disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5 text-amber-300" />
            {submitting ? 'Completing Sale...' : `Confirm Sale (${totalAmount.toFixed(2)} ETB)`}
          </button>
        </div>
      </BottomSheet>

      {/* PRINTABLE RECEIPT MODAL */}
      {completedSale && (
        <div className="fixed inset-0 bg-[#2d2d25]/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#fcfcfb] rounded-3xl shadow-2xl border border-[#ebd8d0] w-full max-w-xs overflow-hidden text-[#2d2d2d]">
            <div className="p-5 text-center font-mono text-xs space-y-2 border-b border-[#e2e2d8]">
              <div className="flex justify-center mb-1">
                <AbuqelemsisLogo variant="badge" />
              </div>
              <h3 className="font-serif font-bold text-base text-[#5d1123]">
                {settings?.shopName || t('app.fullname')}
              </h3>
              <p className="text-[10px] text-[#7a7a6a]">
                {settings?.address || (language === 'am' ? 'አዲስ አበባ፣ ኢትዮጵያ' : 'Addis Ababa, Ethiopia')}
              </p>

              <div className="border-t border-b border-dashed border-[#ebd8d0] py-2 text-left space-y-1 text-[10px]">
                <div>{language === 'am' ? 'ደረሰኝ ቁጥር:' : 'Receipt:'} <span className="font-bold">{completedSale.saleNumber}</span></div>
                <div>{language === 'am' ? 'ቀን:' : 'Date:'} {new Date(completedSale.saleDate).toLocaleString()}</div>
                <div>{language === 'am' ? 'ካሼር:' : 'Cashier:'} {completedSale.cashierName}</div>
                <div>{language === 'am' ? 'የክፍያ መንገድ:' : 'Method:'} <span className="font-bold">{completedSale.paymentMethod}</span></div>
              </div>

              <div className="space-y-1 text-left text-[11px]">
                {completedSale.items.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="truncate pr-1">{item.quantity}x {item.productName}</span>
                    <span className="font-bold">{item.totalSellingPrice.toFixed(2)} ETB</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-[#ebd8d0] pt-2 flex justify-between font-bold text-sm text-[#2d2d2d]">
                <span>{language === 'am' ? 'ጠቅላላ ድምር:' : 'TOTAL:'}</span>
                <span className="text-[#5d1123]">{completedSale.totalAmount.toFixed(2)} ETB</span>
              </div>
            </div>

            <div className="p-3 bg-[#fcf7f4] flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 bg-[#5d1123] text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 hover:bg-[#4a0d1b] transition"
              >
                <Printer className="w-4 h-4 text-amber-300" /> {language === 'am' ? 'ሕትመት (Print)' : 'Print'}
              </button>
              <button
                onClick={() => setCompletedSale(null)}
                className="bg-[#f5f5f0] border border-[#e2e2d8] text-[#2d2d2d] text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-[#e8e8df]"
              >
                {language === 'am' ? 'አዲስ ሽያጭ' : 'New Sale'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
