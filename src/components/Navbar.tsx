'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  CalendarCheck,
  LayoutDashboard,
  ShieldCheck,
  Sun,
  Moon,
  LogIn,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useTripGenie } from '@/context/TripGenieContext';

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const { theme, toggleTheme, user, reservations } = useTripGenie();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Explore Pakistan', icon: <Compass className="w-4 h-4" /> },
    { href: '/bookings', label: 'Reserve & Book', icon: <CalendarCheck className="w-4 h-4" /> },
    {
      href: '/dashboard',
      label: 'My Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
      badge: reservations.length,
    },
    ...(user?.role === 'admin'
      ? [{ href: '/admin', label: 'Admin Portal', icon: <ShieldCheck className="w-4 h-4" /> }]
      : []),
  ];

  return (
    <header className="fixed top-0 inset-x-0 z-50 px-4 sm:px-6 pt-3 pointer-events-none">
      <div className="max-w-7xl mx-auto glass-panel rounded-2xl px-4 sm:px-6 py-3 flex items-center justify-between shadow-xl pointer-events-auto">
        <Link href="/" className="hover:opacity-90 transition">
          <BrandLogo size="sm" showTagline />
        </Link>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-1.5">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)] hover:bg-emerald-500/10'
                }`}
              >
                {link.icon}
                <span>{link.label}</span>
                {link.badge !== undefined && link.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-amber-500/20 text-amber-500'
                    }`}
                  >
                    {link.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden md:flex items-center gap-2.5">
          <button
            onClick={toggleTheme}
            aria-label="Toggle Light/Dark Theme"
            className="p-2 rounded-xl border border-[var(--tg-border)] text-[var(--tg-text-secondary)] hover:text-amber-500 hover:bg-emerald-500/10 transition cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <Link
              href={user.role === 'admin' ? '/admin' : '/dashboard'}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--tg-border)] hover:border-emerald-500/50 transition"
            >
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-sky-500 text-white font-bold text-xs flex items-center justify-center">
                {user.avatarInitials}
              </span>
              <div className="text-left leading-tight">
                <span className="text-xs font-bold block text-[var(--tg-text-primary)]">
                  {user.name.split(' ')[0]}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-emerald-500 font-semibold">
                  {user.role}
                </span>
              </div>
            </Link>
          ) : (
            <Link
              href="/auth"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:brightness-110 text-white font-semibold text-xs shadow-lg shadow-emerald-600/20 transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </Link>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
          className="lg:hidden p-2 rounded-xl border border-[var(--tg-border)] text-[var(--tg-text-primary)] cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden mt-2 max-w-7xl mx-auto glass-panel rounded-2xl p-4 space-y-2 pointer-events-auto animate-fade-up">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-[var(--tg-text-primary)] hover:bg-emerald-500/10'
                }`}
              >
                <span className="flex items-center gap-2">
                  {link.icon}
                  {link.label}
                </span>
              </Link>
            );
          })}
          <div className="pt-2 border-t border-[var(--tg-border)] flex items-center justify-between">
            <button
              onClick={toggleTheme}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--tg-border)] text-xs font-semibold text-[var(--tg-text-primary)]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
            <Link
              href="/auth"
              onClick={() => setMobileOpen(false)}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              {user ? 'Account' : 'Sign In / Join'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
