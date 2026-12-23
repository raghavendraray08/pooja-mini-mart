'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import BottomNav from '@/components/BottomNav';
import { LogOut, User } from 'lucide-react';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function LoginPage() {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage(error.message);
    } else {
      setUser(data.user);
      setMessage('Logged in successfully');
    }
    setLoading(false);
  };

  const handleSignUp = async () => {
    setLoading(true);
    setMessage('');
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Account created. You can now log in.');
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setMessage('Logged out successfully');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4">
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mt-6">
        <h1 className="text-lg font-extrabold text-slate-900 mb-1">Pooja Mini Mart Account</h1>
        <p className="text-xs text-slate-500 mb-5">
          Sign in to view your orders and reorder quickly
        </p>

        {user ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
              <User className="w-6 h-6 text-emerald-700" />
              <div className="min-w-0">
                <p className="text-xs text-emerald-700 font-semibold">Signed in as</p>
                <p className="text-sm font-bold text-slate-900 truncate">{user.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-bold py-2.5 rounded-xl transition"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-2.5 rounded-xl transition"
            >
              {loading ? 'Please wait...' : 'Login'}
            </button>
            <button
              type="button"
              onClick={handleSignUp}
              disabled={loading}
              className="w-full border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-sm font-bold py-2.5 rounded-xl transition"
            >
              Create New Account
            </button>
          </form>
        )}

        {message && (
          <p className="text-xs text-center font-medium text-emerald-700 mt-4">{message}</p>
        )}
      </div>

      <BottomNav />
    </div>
  );
}