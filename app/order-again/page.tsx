'use client';

import BottomNav from '@/components/BottomNav';
import Link from 'next/link';

export default function OrderAgainPage() {
  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-lg font-extrabold text-slate-900 mb-1">Order Again</h1>
        <p className="text-xs text-slate-500 mb-4">
          Quickly reorder your frequently bought items
        </p>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
          <p className="text-sm text-slate-600 mb-3">
            Your previously ordered products will appear here once you place an order.
          </p>
          <Link
            href="/"
            className="inline-block bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
          >
            Browse Products
          </Link>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}