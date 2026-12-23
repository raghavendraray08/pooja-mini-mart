"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import BottomNav from "@/components/BottomNav";
import { LogOut, User } from "lucide-react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [isSignUp, setIsSignUp] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setIsError(true);
      setMessage(error.message);
    } else {
      setUser(data.user);
      setMessage("Logged in successfully! Redirecting...");
      setTimeout(() => {
        router.push("/");
      }, 1000);
    }
    setLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    if (password.length < 6) {
      setIsError(true);
      setMessage("Password must be at least 6 characters.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone,
        },
      },
    });

    if (error) {
      setIsError(true);
      setMessage(error.message);
    } else if (data.user) {
      setMessage("Account created successfully! Please login now.");
      setIsSignUp(false);
      setPassword("");
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setMessage("Logged out successfully.");
    setIsError(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4">
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mt-6">
        <h1 className="text-lg font-extrabold text-slate-900 mb-1">
          Pooja Mini Mart Account
        </h1>
        <p className="text-xs text-slate-500 mb-5">
          {user
            ? "Manage your account and view your orders"
            : isSignUp
              ? "Create a new account to place orders easily"
              : "Sign in to place orders and reorder quickly"}
        </p>

        {user ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
              <User className="w-6 h-6 text-emerald-700 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-emerald-700 font-semibold">
                  {user.user_metadata?.full_name || "Customer"}
                </p>
                <p className="text-sm font-bold text-slate-900 truncate">
                  {user.email}
                </p>
                {user.user_metadata?.phone && (
                  <p className="text-xs text-slate-600">
                    {user.user_metadata.phone}
                  </p>
                )}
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
          <>
            {/* Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-xl mb-4">
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(false);
                  setMessage("");
                  setIsError(false);
                }}
                className={`flex-1 text-xs font-bold py-2 rounded-lg transition ${
                  !isSignUp
                    ? "bg-white text-emerald-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(true);
                  setMessage("");
                  setIsError(false);
                }}
                className={`flex-1 text-xs font-bold py-2 rounded-lg transition ${
                  isSignUp
                    ? "bg-white text-emerald-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Create New Account
              </button>
            </div>

            {isSignUp ? (
              /* Create New Account Form */
              <form onSubmit={handleSignUp} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
                <input
                  type="tel"
                  required
                  placeholder="10-digit Mobile Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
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
                  placeholder="Create Password (min 6 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-2.5 rounded-xl transition"
                >
                  {loading ? "Creating account..." : "Create Account"}
                </button>
              </form>
            ) : (
              /* Login Form */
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
                  {loading ? "Logging in..." : "Login"}
                </button>
              </form>
            )}
          </>
        )}

        {message && (
          <p
            className={`text-xs text-center font-medium mt-4 ${
              isError ? "text-red-600" : "text-emerald-700"
            }`}
          >
            {message}
          </p>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
