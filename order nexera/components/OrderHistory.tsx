import React from 'react';
import { Order } from '../types';
import { Clock, ShoppingBag, Sparkles, User, Phone, Truck } from 'lucide-react';

interface OrderHistoryProps {
  orders: Order[];
}

export const OrderHistory: React.FC<OrderHistoryProps> = ({ orders }) => {
  if (orders.length === 0) {
    return (
      <div className="text-center py-20 text-slate-400">
        <ShoppingBag className="w-16 h-16 mx-auto mb-4 opacity-50" />
        <p className="text-xl">ยังไม่มีประวัติการสั่งซื้อ</p>
      </div>
    );
  }

  // Sort by newest first
  const sortedOrders = [...orders].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-6 pb-20">
      <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
        <Clock className="w-6 h-6" />
        ประวัติการสั่งซื้อ
      </h2>
      
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        {sortedOrders.map((order) => {
           // Fallback for totalShipping if undefined (for older orders in potential persistent storage)
           const shippingTotal = order.totalShipping || order.items.reduce((acc, item) => acc + ((item.shippingCost || 0) * item.quantity), 0);
           const itemsTotal = order.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);

           return (
          <div key={order.id} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="bg-slate-50 p-4 border-b border-slate-100 flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 font-semibold text-slate-700">
                  <User className="w-4 h-4" /> {order.customerName}
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-500 mt-1">
                  <Phone className="w-4 h-4" /> {order.customerPhone}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-slate-400">
                  {new Date(order.date).toLocaleString('th-TH', { 
                    day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute:'2-digit' 
                  })}
                </div>
                <div className="font-bold text-emerald-600 mt-1 text-lg">
                  ฿{order.totalPrice.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="p-4">
              <h4 className="text-sm font-semibold text-slate-600 mb-2">รายการสินค้า:</h4>
              <ul className="space-y-2 mb-4">
                {order.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between text-sm text-slate-700 border-b border-slate-50 last:border-0 pb-1">
                    <span>{item.name} <span className="text-slate-400">x {item.quantity}</span></span>
                    <span>฿{(item.price * item.quantity).toLocaleString()}</span>
                  </li>
                ))}
              </ul>

              {/* Summary Breakdown */}
              <div className="bg-slate-50 rounded-lg p-3 mb-4 text-sm space-y-1">
                 <div className="flex justify-between text-slate-600">
                    <span>ค่าสินค้า</span>
                    <span>฿{itemsTotal.toLocaleString()}</span>
                 </div>
                 <div className="flex justify-between text-slate-600">
                    <span className="flex items-center gap-1"><Truck className="w-3 h-3"/> ค่าจัดส่ง</span>
                    <span>฿{shippingTotal.toLocaleString()}</span>
                 </div>
                 <div className="flex justify-between font-bold text-slate-800 pt-2 border-t border-slate-200 mt-1">
                    <span>ยอดรวมสุทธิ</span>
                    <span>฿{order.totalPrice.toLocaleString()}</span>
                 </div>
              </div>

              {/* AI Summary Section */}
              <div className={`bg-indigo-50 rounded-lg p-3 text-sm border border-indigo-100 transition-all duration-500 ${order.isLoadingAi ? 'opacity-70 animate-pulse' : 'opacity-100'}`}>
                <div className="flex items-center gap-2 text-indigo-700 font-semibold mb-1">
                  <Sparkles className="w-4 h-4" />
                  <span>ข้อความจาก AI Assistant</span>
                </div>
                <p className="text-indigo-800 leading-relaxed">
                  {order.isLoadingAi ? "กำลังสร้างข้อความสุดพิเศษสำหรับคุณ..." : (order.aiSummary || "ขอบคุณที่ใช้บริการ")}
                </p>
              </div>
            </div>
          </div>
        )})}
      </div>
    </div>
  );
};