'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import BottomNav from '@/components/BottomNav';
import Link from 'next/link';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Order {
  id: string | number;
  customer_name?: string;
  customer_phone?: string;
  total_amount?: number;
  status?: string;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      setOrders((data as Order[]) || []);
      setLoading(false);
    };
    fetchOrders();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-lg font-extrabold text-slate-900 mb-3">Your Orders</h1>

        {loading ? (
          <p className="text-sm text-slate-500">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
            <p className="text-sm text-slate-600 mb-3">No orders placed yet.</p>
            <Link
              href="/"
              className="inline-block bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-900">
                    Order #{String(order.id).slice(0, 8)}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    {order.status || 'Confirmed'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-1">
                  {order.customer_name} • {order.customer_phone}
                </p>
                <p className="text-xs font-bold text-slate-900">
                  Total: ₹{order.total_amount}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}