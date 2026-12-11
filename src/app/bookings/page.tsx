'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Calendar,
  Users,
  Star,
  ShieldCheck,
  CreditCard,
  Smartphone,
  Building2,
  CheckCircle2,
  AlertCircle,
  X,
  Info,
  SlidersHorizontal,
  Download,
  XCircle,
  Database,
  History,
} from 'lucide-react';
import {
  BOOKING_CATEGORIES,
  BOOKING_PROVIDERS,
  formatPkr,
} from '@/data/pakistanData';
import type {
  BookingCategory,
  BookingProviderOption,
  PaymentGateway,
  ReservationRecord,
} from '@/types/pakistan';
import { useTripGenie } from '@/context/TripGenieContext';
import type { IntegrationItem } from '@/lib/integrations';

export default function BookingsPage() {
  const {
    user,
    destinations,
    reservations,
    addReservation,
    cancelReservation,
    markReservationPaid,
    dispatchNotification,
  } = useTripGenie();

  // View toggle: browse providers vs customer booking history
  const [activeView, setActiveView] = useState<'browse' | 'history'>('browse');

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<BookingCategory | 'all'>('all');
  const [destFilter, setDestFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc' | 'rating'>(
    'recommended'
  );
  const [maxPricePkr, setMaxPricePkr] = useState<number>(100000);

  // Shared Date & Guest states (top bar + booking form)
  const [checkInDate, setCheckInDate] = useState('2026-12-20');
  const [checkOutDate, setCheckOutDate] = useState('2026-12-23');
  const [guests, setGuests] = useState(2);

  // Selected provider & booking form states
  const [selectedProvider, setSelectedProvider] = useState<BookingProviderOption | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+92 300 ');
  const [specialRequests, setSpecialRequests] = useState('');

  // Server & Integration states
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);
  const [createdRes, setCreatedRes] = useState<ReservationRecord | null>(null);
  const [supabasePersisted, setSupabasePersisted] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

  // Read URL query parameters safely on client without blocking Suspense
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('category') as BookingCategory | null;
    const dest = params.get('dest');
    if (cat && BOOKING_CATEGORIES.some((c) => c.id === cat)) {
      setCategoryFilter(cat);
    }
    if (dest) {
      setDestFilter(dest);
    }
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setIntegrations(d.integrations || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
      setCustomerPhone((prev) => (prev === '+92 300 ' ? user.phone : prev));
    }
  }, [user]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    BOOKING_PROVIDERS.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, []);

  const filteredProviders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = BOOKING_PROVIDERS.filter((p) => {
      const catOk = categoryFilter === 'all' || p.category === categoryFilter;
      const destOk = destFilter === 'all' || p.destinationId === destFilter;
      const priceOk = p.pricePkr <= maxPricePkr;
      const searchOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.providerName.toLowerCase().includes(q) ||
        p.destinationName.toLowerCase().includes(q) ||
        p.highlights.some((h) => h.toLowerCase().includes(q));
      return catOk && destOk && priceOk && searchOk;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.pricePkr - b.pricePkr);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.pricePkr - a.pricePkr);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [categoryFilter, destFilter, maxPricePkr, searchQuery, sortBy]);

  const activeCategoryMeta = useMemo(() => {
    if (!selectedProvider) return null;
    return BOOKING_CATEGORIES.find((c) => c.id === selectedProvider.category) || null;
  }, [selectedProvider]);

  const nightsOrUnits = useMemo(() => {
    if (!activeCategoryMeta?.needsCheckoutDate) return 1;
    const d1 = new Date(checkInDate).getTime();
    const d2 = new Date(checkOutDate).getTime();
    const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
    return Math.max(1, diff || 1);
  }, [activeCategoryMeta, checkInDate, checkOutDate]);

  const priceBreakdown = useMemo(() => {
    if (!selectedProvider) return { subtotal: 0, fee: 0, tax: 0, total: 0 };
    const mult =
      selectedProvider.priceUnit === 'per person'
        ? guests * nightsOrUnits
        : nightsOrUnits;
    const subtotal = selectedProvider.pricePkr * mult;
    const fee = Math.round(subtotal * 0.04);
    const tax = Math.round(subtotal * 0.05);
    return { subtotal, fee, tax, total: subtotal + fee + tax };
  }, [selectedProvider, guests, nightsOrUnits]);

  const isGatewayConfigured = (id: string) =>
    integrations.find((i) => i.id === id)?.configured ?? false;

  const isSupabaseConfigured = isGatewayConfigured('supabase');

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) return;
    setSubmitting(true);
    setFormError(null);
    setPaymentMessage(null);

    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id || 'guest',
          customerName,
          customerEmail,
          customerPhone,
          providerId: selectedProvider.id,
          checkInDate,
          checkOutDate: activeCategoryMeta?.needsCheckoutDate ? checkOutDate : checkInDate,
          guests,
          nightsOrUnits,
          specialRequests,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Could not submit reservation.');
        return;
      }
      if (data.reservation) {
        addReservation(data.reservation);
        setCreatedRes(data.reservation);
        setSupabasePersisted(Boolean(data.persistedToSupabase));
        await dispatchNotification({
          to: customerEmail,
          eventType: 'booking_request',
          subject: `Booking Request Received (${data.reservation.bookingRef})`,
          details: `${selectedProvider.title} for ${guests} guest(s) on ${checkInDate}. Total: ${formatPkr(
            data.reservation.totalPkr
          )}.`,
        });
      }
    } catch {
      setFormError('Network error submitting reservation. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGatewayCheckout = async (gateway: PaymentGateway) => {
    if (!createdRes) return;
    setPaymentMessage(null);

    if (gateway !== 'pay_at_property' && !isGatewayConfigured(gateway)) {
      setPaymentMessage(
        `${gateway.replace('_', ' ').toUpperCase()} merchant credentials are not configured yet. Live payments are disabled until merchant approval and environment variables are added.`
      );
      return;
    }

    const res = await fetch('/api/payments/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingRef: createdRes.bookingRef,
        gateway,
        amountPkr: createdRes.totalPkr,
      }),
    });
    const data = await res.json();

    if (data.mode === 'credentials_required') {
      setPaymentMessage(data.message);
      return;
    }

    if (gateway === 'pay_at_property') {
      // Keep status honest: reservation request remains pending provider confirmation
      setCreatedRes((prev) =>
        prev
          ? {
              ...prev,
              paymentGateway: 'pay_at_property',
              transactionRef: data.transactionRef,
            }
          : null
      );
      setPaymentMessage(data.message);
      return;
    }

    markReservationPaid(createdRes.id, gateway, data.transactionRef);
    setCreatedRes((prev) =>
      prev
        ? {
            ...prev,
            status: 'confirmed',
            paymentStatus: 'paid',
            paymentGateway: gateway,
            transactionRef: data.transactionRef,
          }
        : null
    );
    await dispatchNotification({
      to: createdRes.customerEmail,
      eventType: 'payment_confirmation',
      subject: `Payment & Booking Confirmed (${createdRes.bookingRef})`,
      details: `Reference ${data.transactionRef} via ${gateway}.`,
    });
    setPaymentMessage(data.message);
  };

  const handleCancelBooking = async (res: ReservationRecord) => {
    cancelReservation(res.id);
    try {
      await fetch('/api/reservations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingRef: res.bookingRef, status: 'cancelled' }),
      });
    } catch {
      // non-blocking
    }
    await dispatchNotification({
      to: res.customerEmail,
      eventType: 'cancellation_update',
      subject: `Booking Cancelled (${res.bookingRef})`,
      details: `Your reservation for ${res.providerTitle} has been cancelled.`,
    });
  };

  const downloadReceipt = (res: ReservationRecord) => {
    const content = [
      '========================================',
      '        TRIPGENIE PAKISTAN RECEIPT      ',
      '========================================',
      `Booking Reference : ${res.bookingRef}`,
      `Customer          : ${res.customerName} (${res.customerEmail})`,
      `Service           : ${res.providerTitle}`,
      `Provider          : ${res.providerName}`,
      `Destination       : ${res.destinationName}`,
      `Dates             : ${res.checkInDate} to ${res.checkOutDate}`,
      `Guests            : ${res.guests}`,
      `Subtotal          : ${formatPkr(res.subtotalPkr)}`,
      `Service Fee (4%)  : ${formatPkr(res.serviceFeePkr)}`,
      `Tax (5%)          : ${formatPkr(res.taxPkr)}`,
      `TOTAL             : ${formatPkr(res.totalPkr)}`,
      `Booking Status    : ${res.status}`,
      `Payment Status    : ${res.paymentStatus}`,
      `Transaction Ref   : ${res.transactionRef || 'Pending'}`,
      '========================================',
      `Cancellation: ${res.cancellationPolicy}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TripGenie-Receipt-${res.bookingRef}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-20 space-y-8">
      {/* Header + View Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-500">
            TripGenie Pakistan Reservation Engine
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--tg-text-primary)] mt-1">
            Reserve across Pakistan
          </h1>
          <p className="text-sm text-[var(--tg-text-muted)] mt-2 max-w-2xl">
            10 verified travel categories with transparent PKR pricing, cancellation policies, and
            honest provider-confirmed reservation requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-2xl surface-card">
            <button
              onClick={() => setActiveView('browse')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                activeView === 'browse'
                  ? 'bg-emerald-600 text-white'
                  : 'text-[var(--tg-text-secondary)]'
              }`}
            >
              Browse Services ({filteredProviders.length})
            </button>
            <button
              onClick={() => setActiveView('history')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                activeView === 'history'
                  ? 'bg-emerald-600 text-white'
                  : 'text-[var(--tg-text-secondary)]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Booking History ({reservations.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* System Status Banner (Honest Supabase & Payment Gateway Status) */}
      <div className="glass-panel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-500 shrink-0" />
          <span className="text-[var(--tg-text-secondary)]">
            <strong>Database:</strong>{' '}
            {isSupabaseConfigured
              ? 'Connected to Supabase PostgreSQL'
              : 'Local session fallback (Add Supabase env vars for cloud persistence)'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['easypaisa', 'jazzcash', 'bank_card'] as const).map((gw) => (
            <span
              key={gw}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                isGatewayConfigured(gw)
                  ? 'bg-emerald-500/20 text-emerald-500'
                  : 'bg-amber-500/15 text-amber-500'
              }`}
            >
              {gw.replace('_', ' ').toUpperCase()}:{' '}
              {isGatewayConfigured(gw) ? 'Live' : 'Credentials Required'}
            </span>
          ))}
        </div>
      </div>

      {activeView === 'browse' ? (
        <>
          {/* All 10 Booking Categories with Attractive Images */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-500">
                All 10 Booking Categories
              </h2>
              {categoryFilter !== 'all' && (
                <button
                  onClick={() => setCategoryFilter('all')}
                  className="text-xs font-bold text-amber-500 hover:underline cursor-pointer"
                >
                  Show All Categories
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
              {BOOKING_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setCategoryFilter(active ? 'all' : cat.id)}
                    className={`group relative rounded-2xl overflow-hidden border text-left transition cursor-pointer h-28 flex flex-col justify-end p-2.5 ${
                      active
                        ? 'border-emerald-400 ring-2 ring-emerald-500/40'
                        : 'border-[var(--tg-border)] hover:border-emerald-500/50'
                    }`}
                  >
                    <img
                      src={cat.image}
                      alt={cat.label}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div
                      className={`absolute inset-0 ${
                        active
                          ? 'bg-gradient-to-t from-emerald-950/95 via-emerald-950/55 to-transparent'
                          : 'bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent'
                      }`}
                    />
                    <div className="relative z-10">
                      <span className="text-[11px] font-extrabold text-white block leading-tight">
                        {cat.label}
                      </span>
                      <span className="text-[10px] text-emerald-300 font-semibold">
                        {categoryCounts[cat.id] || 0} options
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search, Date, Guest & Filter Bar */}
          <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              {/* Keyword Search */}
              <div className="lg:col-span-2 relative">
                <Search className="w-4 h-4 text-[var(--tg-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hotel, city, tour, 4x4..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)] focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Destination */}
              <select
                value={destFilter}
                onChange={(e) => setDestFilter(e.target.value)}
                aria-label="Filter by destination"
                className="px-3 py-2.5 rounded-xl surface-card text-xs font-semibold text-[var(--tg-text-primary)] focus:outline-none cursor-pointer"
              >
                <option value="all">All Destinations</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>

              {/* Check-in Date */}
              <input
                type="date"
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                aria-label="Check-in Date"
                className="px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
              />

              {/* Check-out Date */}
              <input
                type="date"
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
                aria-label="Check-out Date"
                className="px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
              />

              {/* Guests */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl surface-card">
                <Users className="w-4 h-4 text-emerald-500 shrink-0" />
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={guests}
                  onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))}
                  aria-label="Number of guests"
                  className="w-full bg-transparent text-xs font-bold text-[var(--tg-text-primary)] focus:outline-none"
                />
                <span className="text-[11px] text-[var(--tg-text-muted)]">Guests</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[var(--tg-border)]">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[var(--tg-text-muted)] flex items-center gap-1">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-500" /> Sort:
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sort results"
                  className="px-3 py-1.5 rounded-xl surface-card text-xs font-semibold text-[var(--tg-text-primary)] cursor-pointer"
                >
                  <option value="recommended">Recommended</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-[var(--tg-text-secondary)]">
                  Max Price: <strong>{formatPkr(maxPricePkr)}</strong>
                </span>
                <input
                  type="range"
                  min={5000}
                  max={100000}
                  step={2500}
                  value={maxPricePkr}
                  onChange={(e) => setMaxPricePkr(Number(e.target.value))}
                  className="accent-emerald-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Provider Cards Grid */}
          {filteredProviders.length === 0 ? (
            <div className="surface-card rounded-3xl p-12 text-center space-y-3">
              <p className="text-sm text-[var(--tg-text-muted)]">
                No providers match your current search or filter criteria.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                  setDestFilter('all');
                  setMaxPricePkr(100000);
                }}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProviders.map((prov) => (
                <article
                  key={prov.id}
                  className="surface-card rounded-3xl overflow-hidden shadow-lg hover:border-emerald-500/40 transition flex flex-col"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={prov.image}
                      alt={prov.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 right-3 flex justify-between items-center">
                      <span className="px-2.5 py-1 rounded-full bg-slate-950/75 text-[10px] font-bold uppercase text-amber-300 border border-white/15">
                        {prov.category.replace('_', ' ')}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-slate-950/75 text-xs font-bold text-white flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {prov.rating}
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-4 right-4">
                      <p className="text-[11px] text-emerald-300 font-semibold">
                        {prov.providerName} • {prov.destinationName}
                      </p>
                      <h3 className="text-base font-bold text-white leading-snug">{prov.title}</h3>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-400 font-semibold">
                        <Info className="w-3.5 h-3.5" />
                        <span>
                          {prov.availabilityMode === 'live_provider'
                            ? 'Live Instant Availability'
                            : 'Reservation Request (Provider Confirmed)'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {prov.highlights.map((h) => (
                          <span
                            key={h}
                            className="text-[10px] px-2 py-0.5 rounded-full border border-[var(--tg-border)] text-[var(--tg-text-muted)]"
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                      <p className="text-[11px] text-[var(--tg-text-muted)]">
                        <strong>Cancellation:</strong> {prov.cancellationPolicy}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[var(--tg-border)] flex items-center justify-between">
                      <div>
                        <span className="text-lg font-extrabold text-[var(--tg-text-primary)]">
                          {formatPkr(prov.pricePkr)}
                        </span>
                        <span className="text-[11px] text-[var(--tg-text-muted)] block">
                          {prov.priceUnit}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedProvider(prov);
                          setCreatedRes(null);
                          setFormError(null);
                          setPaymentMessage(null);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition"
                      >
                        Request Booking
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Customer Booking History & Cancellation View */
        <div className="space-y-4">
          {reservations.length === 0 ? (
            <div className="surface-card rounded-3xl p-10 text-center space-y-3">
              <p className="text-sm text-[var(--tg-text-muted)]">
                You have no reservations yet.
              </p>
              <button
                onClick={() => setActiveView('browse')}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                Browse 10 Categories
              </button>
            </div>
          ) : (
            reservations.map((res) => (
              <div
                key={res.id}
                className="surface-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-emerald-500">
                      {res.bookingRef}
                    </span>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 font-bold">
                      {res.status.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-bold">
                      Payment: {res.paymentStatus}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[var(--tg-text-primary)]">
                    {res.providerTitle}
                  </h3>
                  <p className="text-xs text-[var(--tg-text-muted)]">
                    {res.destinationName} • {res.checkInDate} to {res.checkOutDate} • {res.guests}{' '}
                    guest(s)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-left lg:text-right mr-2">
                    <p className="text-base font-extrabold text-[var(--tg-text-primary)]">
                      {formatPkr(res.totalPkr)}
                    </p>
                    <p className="text-[11px] text-[var(--tg-text-muted)]">
                      {res.paymentGateway ? res.paymentGateway.replace('_', ' ') : 'Unpaid'}
                    </p>
                  </div>

                  <button
                    onClick={() => downloadReceipt(res)}
                    className="px-3.5 py-2 rounded-xl surface-card hover:border-emerald-500 text-xs font-semibold text-[var(--tg-text-primary)] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Receipt
                  </button>

                  {res.status !== 'cancelled' && res.status !== 'refunded' && (
                    <button
                      onClick={() => handleCancelBooking(res)}
                      className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Booking & Payment Modal */}
      {selectedProvider && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedProvider(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 my-8 animate-fade-up"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--tg-border)] pb-4">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-emerald-500">
                  {selectedProvider.providerName} • {selectedProvider.destinationName}
                </span>
                <h2 className="text-xl font-extrabold text-[var(--tg-text-primary)] mt-0.5">
                  {selectedProvider.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedProvider(null)}
                aria-label="Close booking dialog"
                className="p-2 rounded-full border border-[var(--tg-border)] text-[var(--tg-text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!createdRes ? (
              <form onSubmit={handleSubmitBooking} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-[var(--tg-text-muted)] block mb-1">
                      <Calendar className="w-3 h-3 inline mr-1" /> Check-in / Date
                    </label>
                    <input
                      type="date"
                      required
                      value={checkInDate}
                      onChange={(e) => setCheckInDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                    />
                  </div>
                  {activeCategoryMeta?.needsCheckoutDate && (
                    <div>
                      <label className="text-[11px] font-bold text-[var(--tg-text-muted)] block mb-1">
                        Check-out Date
                      </label>
                      <input
                        type="date"
                        required
                        value={checkOutDate}
                        onChange={(e) => setCheckOutDate(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                      />
                    </div>
                  )}
                  <div>
                    <label className="text-[11px] font-bold text-[var(--tg-text-muted)] block mb-1">
                      <Users className="w-3 h-3 inline mr-1" /> People (Max{' '}
                      {selectedProvider.maxGuests})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={selectedProvider.maxGuests}
                      value={guests}
                      onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="+92 300 1234567"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                  />
                </div>

                <textarea
                  rows={2}
                  placeholder="Special requests (e.g. airport pickup, vegetarian meals, child seat)..."
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                />

                {/* Price Breakdown */}
                <div className="surface-card rounded-2xl p-4 space-y-1.5 text-xs">
                  <div className="flex justify-between text-[var(--tg-text-secondary)]">
                    <span>
                      Base ({nightsOrUnits} unit/night{nightsOrUnits > 1 ? 's' : ''})
                    </span>
                    <span>{formatPkr(priceBreakdown.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--tg-text-secondary)]">
                    <span>Platform Service Fee (4%)</span>
                    <span>{formatPkr(priceBreakdown.fee)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--tg-text-secondary)]">
                    <span>Applicable Taxes (5%)</span>
                    <span>{formatPkr(priceBreakdown.tax)}</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-sm text-[var(--tg-text-primary)] pt-2 border-t border-[var(--tg-border)]">
                    <span>Total Amount</span>
                    <span className="text-emerald-500">{formatPkr(priceBreakdown.total)}</span>
                  </div>
                </div>

                <p className="text-[11px] text-[var(--tg-text-muted)]">
                  <strong>Refund Policy:</strong> {selectedProvider.refundPolicy}
                </p>

                {formError && (
                  <p className="text-xs text-rose-500 font-semibold">{formError}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white font-bold text-sm cursor-pointer hover:brightness-110 transition"
                >
                  {submitting
                    ? 'Submitting Reservation Request...'
                    : 'Submit Reservation Request'}
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-[var(--tg-text-primary)]">
                      Reservation Request Recorded — Ref: {createdRes.bookingRef}
                    </p>
                    <p className="text-[var(--tg-text-secondary)]">
                      Status: <strong>{createdRes.status.replace('_', ' ')}</strong> • Payment:{' '}
                      <strong>{createdRes.paymentStatus}</strong> • Total:{' '}
                      <strong>{formatPkr(createdRes.totalPkr)}</strong>
                    </p>
                    <p className="text-[11px] text-[var(--tg-text-muted)]">
                      Database Sync:{' '}
                      {supabasePersisted
                        ? 'Saved to Supabase PostgreSQL'
                        : 'Saved locally (Configure Supabase env vars for cloud database)'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--tg-text-muted)]">
                    Payment Options
                  </h3>
                  <p className="text-[11px] text-[var(--tg-text-muted)] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    Online gateways are activated only after merchant credentials are configured.
                    Raw card numbers are never collected.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      onClick={() => handleGatewayCheckout('easypaisa')}
                      disabled={!isGatewayConfigured('easypaisa')}
                      className={`p-3.5 rounded-2xl surface-card text-left transition ${
                        isGatewayConfigured('easypaisa')
                          ? 'hover:border-emerald-500 cursor-pointer'
                          : 'opacity-65 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--tg-text-primary)] flex items-center gap-1.5">
                          <Smartphone className="w-4 h-4 text-emerald-500" /> Easypaisa
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            isGatewayConfigured('easypaisa')
                              ? 'bg-emerald-500/20 text-emerald-500'
                              : 'bg-amber-500/20 text-amber-500'
                          }`}
                        >
                          {isGatewayConfigured('easypaisa') ? 'Active' : 'Credentials Required'}
                        </span>
                      </div>
                    </button>

                    <button
                      onClick={() => handleGatewayCheckout('jazzcash')}
                      disabled={!isGatewayConfigured('jazzcash')}
                      className={`p-3.5 rounded-2xl surface-card text-left transition ${
                        isGatewayConfigured('jazzcash')
                          ? 'hover:border-emerald-500 cursor-pointer'
                          : 'opacity-65 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--tg-text-primary)] flex items-center gap-1.5">
                          <Smartphone className="w-4 h-4 text-rose-500" /> JazzCash
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            isGatewayConfigured('jazzcash')
                              ? 'bg-emerald-500/20 text-emerald-500'
                              : 'bg-amber-500/20 text-amber-500'
                          }`}
                        >
                          {isGatewayConfigured('jazzcash') ? 'Active' : 'Credentials Required'}
                        </span>
                      </div>
                    </button>

                    <button
                      onClick={() => handleGatewayCheckout('bank_card')}
                      disabled={!isGatewayConfigured('bank_card')}
                      className={`p-3.5 rounded-2xl surface-card text-left transition ${
                        isGatewayConfigured('bank_card')
                          ? 'hover:border-emerald-500 cursor-pointer'
                          : 'opacity-65 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--tg-text-primary)] flex items-center gap-1.5">
                          <CreditCard className="w-4 h-4 text-sky-500" /> Bank Card (Hosted)
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            isGatewayConfigured('bank_card')
                              ? 'bg-emerald-500/20 text-emerald-500'
                              : 'bg-amber-500/20 text-amber-500'
                          }`}
                        >
                          {isGatewayConfigured('bank_card') ? 'Active' : 'Credentials Required'}
                        </span>
                      </div>
                    </button>

                    <button
                      onClick={() => handleGatewayCheckout('pay_at_property')}
                      className="p-3.5 rounded-2xl surface-card hover:border-emerald-500 text-left transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--tg-text-primary)] flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-amber-500" /> Pay at Property
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-500">
                          Available
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {paymentMessage && (
                  <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-[var(--tg-text-primary)] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>{paymentMessage}</span>
                  </div>
                )}

                <div className="flex flex-wrap justify-between gap-3">
                  <button
                    onClick={() => downloadReceipt(createdRes)}
                    className="px-4 py-2.5 rounded-xl surface-card text-xs font-bold text-[var(--tg-text-primary)] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Receipt
                  </button>
                  <Link
                    href="/dashboard"
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    View in My Dashboard
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
