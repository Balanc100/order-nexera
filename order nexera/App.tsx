import React, { useState, useMemo } from 'react';
import { ShoppingCart, List, CheckCircle, Plus, Minus, Trash2, Store, Package, Search, Truck } from 'lucide-react';
import { INITIAL_PRODUCTS } from './constants';
import { Product, CartItem, Order, ViewState } from './types';
import { OrderHistory } from './components/OrderHistory';
import { generateOrderSummary } from './services/geminiService';

const App: React.FC = () => {
  const [products] = useState<Product[]>(INITIAL_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [view, setView] = useState<ViewState>('shop');
  
  // Customer Form State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Brand grouping
  const productsByBrand = useMemo(() => {
    const groups: Record<string, Product[]> = {};
    products.forEach(p => {
      if (!groups[p.brand]) groups[p.brand] = [];
      groups[p.brand].push(p);
    });
    return groups;
  }, [products]);

  const brands = Object.keys(productsByBrand);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        // Check stock limit
        if (existing.quantity >= product.stock) return prev;
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.id === productId) {
          const newQty = item.quantity + delta;
          if (newQty <= 0) return item; // Handle remove separately or block
          // Check stock
          const product = products.find(p => p.id === productId);
          if (product && newQty > product.stock) return item;
          return { ...item, quantity: newQty };
        }
        return item;
      });
    });
  };

  const cartItemTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartShippingTotal = cart.reduce((sum, item) => sum + (item.shippingCost * item.quantity), 0);
  const cartGrandTotal = cartItemTotal + cartShippingTotal;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSaveOrder = async () => {
    if (cart.length === 0) {
      alert("กรุณาเลือกสินค้า");
      return;
    }
    if (!customerName || !customerPhone) {
      alert("กรุณากรอกชื่อและเบอร์โทรศัพท์");
      return;
    }

    const newOrder: Order = {
      id: Date.now().toString(),
      customerName,
      customerPhone,
      items: [...cart],
      totalPrice: cartGrandTotal,
      totalShipping: cartShippingTotal,
      date: new Date().toISOString(),
      isLoadingAi: true
    };

    // Optimistic UI: Add order immediately
    setOrders(prev => [newOrder, ...prev]);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setShowSuccessModal(true);

    // Trigger AI in background
    try {
      const summary = await generateOrderSummary(newOrder);
      setOrders(prev => prev.map(o => 
        o.id === newOrder.id ? { ...o, aiSummary: summary, isLoadingAi: false } : o
      ));
    } catch (e) {
        setOrders(prev => prev.map(o => 
            o.id === newOrder.id ? { ...o, isLoadingAi: false } : o
        ));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-24 lg:pb-0">
      {/* Navigation Bar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-emerald-600">
            <Store className="w-8 h-8" />
            <h1 className="text-xl font-bold tracking-tight text-slate-800">Health<span className="text-emerald-600">Store</span></h1>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => setView('shop')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${view === 'shop' ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <Package className="w-5 h-5" />
              <span className="hidden sm:inline">สินค้า</span>
            </button>
            <button 
              onClick={() => setView('history')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${view === 'history' ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <List className="w-5 h-5" />
              <span className="hidden sm:inline">ประวัติการสั่งซื้อ</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {view === 'history' ? (
          <OrderHistory orders={orders} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            
            {/* Left: Product List */}
            <div className="lg:col-span-2 space-y-8">
              {brands.map(brand => (
                <div key={brand} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                  <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b pb-2 border-slate-100">
                    <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-xs uppercase tracking-wider">{brand}</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {productsByBrand[brand].map(product => {
                      const inCart = cart.find(item => item.id === product.id);
                      return (
                        <div key={product.id} className="flex gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-200">
                          <img 
                            src={product.imageUrl} 
                            alt={product.name} 
                            className="w-20 h-20 object-cover rounded-lg bg-slate-200"
                          />
                          <div className="flex-1 flex flex-col justify-between">
                            <div>
                              <h4 className="font-medium text-slate-800 line-clamp-1">{product.name}</h4>
                              <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                                <span className="bg-slate-100 px-1.5 py-0.5 rounded">ค่าส่ง ฿{product.shippingCost}</span>
                                <span>คงเหลือ: {product.stock}</span>
                              </div>
                            </div>
                            <div className="flex justify-between items-center mt-2">
                              <span className="font-bold text-emerald-600">฿{product.price.toLocaleString()}</span>
                              {inCart ? (
                                <div className="flex items-center gap-2 bg-white shadow-sm border rounded-lg px-1 py-0.5">
                                  <button 
                                    onClick={() => {
                                      if (inCart.quantity === 1) removeFromCart(product.id);
                                      else updateQuantity(product.id, -1);
                                    }}
                                    className="p-1 hover:bg-slate-100 rounded text-slate-600"
                                  >
                                    <Minus className="w-4 h-4" />
                                  </button>
                                  <span className="text-sm font-medium w-6 text-center">{inCart.quantity}</span>
                                  <button 
                                    onClick={() => updateQuantity(product.id, 1)}
                                    className="p-1 hover:bg-slate-100 rounded text-emerald-600"
                                    disabled={inCart.quantity >= product.stock}
                                  >
                                    <Plus className="w-4 h-4" />
                                  </button>
                                </div>
                              ) : (
                                <button 
                                  onClick={() => addToCart(product)}
                                  disabled={product.stock === 0}
                                  className="bg-slate-900 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {product.stock === 0 ? 'หมด' : 'เพิ่ม'}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Right: Cart & Form */}
            <div className="lg:col-span-1 space-y-6 sticky top-24">
              {/* Customer Info Form */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                <h3 className="text-lg font-bold text-slate-800 mb-4">ข้อมูลลูกค้า</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">ชื่อลูกค้า</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="กรอกชื่อลูกค้า"
                      className="w-full px-4 py-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">เบอร์โทรศัพท์</label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="081-234-5678"
                      className="w-full px-4 py-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Cart Summary */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-slate-100 ring-1 ring-slate-900/5">
                <div className="flex items-center gap-2 mb-4 pb-4 border-b border-slate-100">
                  <ShoppingCart className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-lg font-bold text-slate-800">สรุปรายการสั่งซื้อ</h3>
                  <span className="ml-auto bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-1 rounded-full">{cartCount} ชิ้น</span>
                </div>
                
                {cart.length === 0 ? (
                  <div className="text-center py-8 text-slate-400">
                    <p>ยังไม่มีสินค้าในตะกร้า</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="max-h-60 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                      {cart.map(item => (
                        <div key={item.id} className="flex justify-between items-start text-sm">
                          <div className="flex flex-col">
                            <span className="text-slate-700 font-medium">{item.name}</span>
                            <span className="text-slate-400 text-xs">
                              {item.quantity} x ฿{item.price.toLocaleString()} 
                              <span className="text-slate-300 mx-1">|</span> 
                              ค่าส่ง ฿{item.shippingCost}
                            </span>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                             <div className="flex items-center gap-3">
                              <span className="font-semibold text-slate-800">฿{(item.quantity * item.price).toLocaleString()}</span>
                              <button 
                                onClick={() => removeFromCart(item.id)}
                                className="text-red-400 hover:text-red-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    <div className="pt-4 border-t border-slate-100 space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-600">รวมค่าสินค้า</span>
                        <span className="font-medium text-slate-900">฿{cartItemTotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm text-slate-600">
                        <span className="flex items-center gap-1"><Truck className="w-3 h-3"/> ค่าจัดส่ง</span>
                        <span className="font-medium">฿{cartShippingTotal.toLocaleString()}</span>
                      </div>
                      
                      <div className="flex justify-between items-center pt-2 mt-2 border-t border-dashed border-slate-200">
                        <span className="font-bold text-slate-800">ยอดรวมสุทธิ</span>
                        <span className="text-2xl font-bold text-emerald-600">฿{cartGrandTotal.toLocaleString()}</span>
                      </div>
                      
                      <button
                        onClick={handleSaveOrder}
                        className="w-full bg-emerald-600 text-white py-3 rounded-xl font-semibold hover:bg-emerald-700 active:scale-[0.98] transition-all shadow-md shadow-emerald-200 mt-2"
                      >
                        บันทึกออเดอร์
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Floating Cart Button */}
      {view === 'shop' && cart.length > 0 && (
        <div className="lg:hidden fixed bottom-4 left-4 right-4 z-40">
           <button 
             onClick={() => {
               window.scrollTo({ top: 0, behavior: 'smooth' });
             }}
             className="w-full bg-slate-900 text-white p-4 rounded-xl shadow-xl flex justify-between items-center"
           >
             <div className="flex items-center gap-2">
               <div className="bg-white/20 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">{cartCount}</div>
               <span className="font-medium">ดูตะกร้าสินค้า</span>
             </div>
             <span className="font-bold text-lg">฿{cartGrandTotal.toLocaleString()}</span>
           </button>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">บันทึกสำเร็จ!</h3>
            <p className="text-slate-500 mb-8">
              ออเดอร์ของคุณถูกบันทึกเรียบร้อยแล้ว <br/>
              ระบบกำลังใช้ AI สร้างใบเสร็จพิเศษให้คุณ...
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => {
                  setShowSuccessModal(false);
                  setView('history');
                }}
                className="flex-1 bg-slate-900 text-white py-2.5 rounded-xl font-medium hover:bg-slate-800 transition-colors"
              >
                ดูประวัติ
              </button>
              <button 
                onClick={() => setShowSuccessModal(false)}
                className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl font-medium hover:bg-slate-200 transition-colors"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;