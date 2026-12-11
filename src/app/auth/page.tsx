'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/BrandLogo';
import { useTripGenie } from '@/context/TripGenieContext';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { ShieldCheck, UserCheck, Mail, Lock, User, Phone } from 'lucide-react';

export default function AuthPage() {
  const router = useRouter();
  const { login, dispatchNotification } = useTripGenie();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+92 300 ');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Islamabad');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);

    try {
      const sb = createSupabaseBrowserClient();
      if (sb) {
        if (mode === 'signup') {
          const { data, error } = await sb.auth.signUp({
            email,
            password,
            options: { data: { full_name: name, phone, city } },
          });
          if (error) {
            setStatusMsg(error.message);
            setLoading(false);
            return;
          }
          login({
            id: data.user?.id || `usr-${Date.now()}`,
            name: name || email.split('@')[0],
            email,
            phone,
            city,
            role: 'customer',
            avatarInitials: (name || email).slice(0, 2).toUpperCase(),
          });
          await dispatchNotification({
            to: email,
            eventType: 'account_registration',
            subject: 'Welcome to TripGenie Pakistan!',
            details: `Your account is ready. Start exploring Hunza, Skardu, Swat & more.`,
          });
          router.push('/dashboard');
          return;
        } else {
          const { data, error } = await sb.auth.signInWithPassword({ email, password });
          if (error) {
            setStatusMsg(error.message);
            setLoading(false);
            return;
          }
          login({
            id: data.user.id,
            name: (data.user.user_metadata?.full_name as string) || email.split('@')[0],
            email: data.user.email || email,
            phone: (data.user.user_metadata?.phone as string) || '+92 300 0000000',
            city: (data.user.user_metadata?.city as string) || 'Islamabad',
            role: email.toLowerCase().includes('admin') ? 'admin' : 'customer',
            avatarInitials: email.slice(0, 2).toUpperCase(),
          });
          router.push('/dashboard');
          return;
        }
      }

      // Local fallback when Supabase env vars are not yet configured
      const displayName = name || email.split('@')[0] || 'Traveler';
      login({
        id: `usr-${Date.now()}`,
        name: displayName,
        email,
        phone,
        city,
        role: 'customer',
        avatarInitials: displayName.slice(0, 2).toUpperCase(),
      });
      if (mode === 'signup') {
        await dispatchNotification({
          to: email,
          eventType: 'account_registration',
          subject: 'Welcome to TripGenie Pakistan!',
          details: 'Account created in TripGenie Pakistan.',
        });
      }
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (role: 'customer' | 'admin') => {
    if (role === 'admin') {
      login({
        id: 'admin-1',
        name: 'Bilal Mansoor (Admin)',
        email: 'admin@tripgenie.pk',
        phone: '+92 321 5550100',
        city: 'Islamabad',
        role: 'admin',
        avatarInitials: 'BM',
      });
      router.push('/admin');
    } else {
      login({
        id: 'demo-customer',
        name: 'Sara Ahmed',
        email: 'sara@tripgenie.pk',
        phone: '+92 300 5551234',
        city: 'Lahore',
        role: 'customer',
        avatarInitials: 'SA',
      });
      router.push('/dashboard');
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-16 px-4 flex items-center justify-center relative overflow-hidden">
      <div className="glass-panel rounded-3xl max-w-md w-full p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo size="lg" showTagline />
          </div>
          <h1 className="text-xl font-extrabold text-[var(--tg-text-primary)] pt-2">
            {mode === 'login' ? 'Sign in to your account' : 'Create your TripGenie account'}
          </h1>
          <p className="text-xs text-[var(--tg-text-muted)]">
            Access reservations, receipts, saved Pakistani destinations &amp; itineraries.
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-xl surface-card">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
              mode === 'login' ? 'bg-emerald-600 text-white' : 'text-[var(--tg-text-muted)]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
              mode === 'signup' ? 'bg-emerald-600 text-white' : 'text-[var(--tg-text-muted)]'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-3">
          {mode === 'signup' && (
            <>
              <div className="relative">
                <User className="w-4 h-4 text-[var(--tg-text-muted)] absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <Phone className="w-4 h-4 text-[var(--tg-text-muted)] absolute left-3 top-3" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-9 pr-2 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                  />
                </div>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                />
              </div>
            </>
          )}

          <div className="relative">
            <Mail className="w-4 h-4 text-[var(--tg-text-muted)] absolute left-3.5 top-3" />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-[var(--tg-text-muted)] absolute left-3.5 top-3" />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
            />
          </div>

          {statusMsg && (
            <p className="text-xs text-rose-500 font-semibold">{statusMsg}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white font-bold text-xs cursor-pointer hover:brightness-110 transition"
          >
            {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="pt-4 border-t border-[var(--tg-border)] space-y-2">
          <p className="text-[11px] text-center text-[var(--tg-text-muted)]">
            Quick Access (Demo Roles)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDemoLogin('customer')}
              className="py-2 px-3 rounded-xl surface-card hover:border-emerald-500 text-xs font-semibold text-[var(--tg-text-primary)] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-500" /> Customer
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('admin')}
              className="py-2 px-3 rounded-xl surface-card hover:border-amber-500 text-xs font-semibold text-[var(--tg-text-primary)] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500" /> Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
