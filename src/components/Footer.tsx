import React from 'react';
import Link from 'next/link';
import { BrandLogo } from './BrandLogo';
import { ShieldCheck, Mail, MapPin } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[var(--tg-border)] bg-[var(--tg-surface)] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3 md:col-span-2">
          <BrandLogo size="md" showTagline />
          <p className="text-xs sm:text-sm text-[var(--tg-text-muted)] max-w-md leading-relaxed">
            Pakistan’s intelligent travel planning &amp; multi-category reservation platform—connecting
            travelers with verified stays, 4x4 expeditions, alpine guides, and heritage dining from
            Hunza to Gwadar.
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--tg-text-secondary)] pt-1">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-500" /> Islamabad, Pakistan
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-amber-500" /> concierge@tripgenie.pk
            </span>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-500 mb-3">
            Platform
          </h4>
          <ul className="space-y-2 text-xs text-[var(--tg-text-secondary)]">
            <li>
              <Link href="/" className="hover:text-emerald-500 transition">
                Explore Destinations
              </Link>
            </li>
            <li>
              <Link href="/bookings" className="hover:text-emerald-500 transition">
                10-Category Reservations
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-emerald-500 transition">
                Customer Dashboard
              </Link>
            </li>
            <li>
              <Link href="/auth" className="hover:text-emerald-500 transition">
                Sign In / Create Account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-500 mb-3">
            Trust &amp; Payments
          </h4>
          <ul className="space-y-2 text-xs text-[var(--tg-text-secondary)]">
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Easypaisa &amp; JazzCash Ready
            </li>
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-500" /> Hosted Card Checkout (No Raw Storage)
            </li>
            <li>
              <Link href="/admin" className="hover:text-emerald-500 transition">
                Admin &amp; Provider Portal
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--tg-border)] py-4 px-4 text-center text-[11px] text-[var(--tg-text-muted)]">
        © 2026 TripGenie Pakistan. Built with Next.js, TypeScript, Tailwind CSS &amp; Supabase.
      </div>
    </footer>
  );
};
