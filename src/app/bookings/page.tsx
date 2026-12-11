'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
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

function BookingsContent() {
  const searchParams = useSearchParams();
  const initialCategory = (searchParams.get('category') as BookingCategory | 'all') || 'all';
  const initialDest = searchParams.get('dest') || 'all';

  const {
    user,
    destinations,
    addReservation,
    markReservationPaid,
    dispatchNotification,
  } = useTripGenie();

  const [categoryFilter, setCategoryFilter] = useState<BookingCategory | 'all'>(initialCategory);
  const [destFilter, setDestFilter] = useState<string>(initialDest);
  const [selectedProvider, setSelectedProvider] = useState<BookingProviderOption | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);

  // Booking form state
  const [checkInDate, setCheckInDate] = useState('2026-12-20');
  const [checkOutDate, setCheckOutDate] = useState('2026-12-23');
  const [guests, setGuests] = useState(2);
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '+92 300 ');
  const [specialRequests, setSpecialRequests] = useState('');

  // Created reservation & payment state
  const [createdRes, setCreatedRes] = useState<ReservationRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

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

  const filteredProviders = useMemo(() => {
    return BOOKING_PROVIDERS.filter((p) => {
      const catOk = categoryFilter === 'all' || p.category === categoryFilter;
      const destOk = destFilter === 'all' || p.destinationId === destFilter;
      return catOk && destOk;
    });
  }, [categoryFilter, destFilter]);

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

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) return;
    setSubmitting(true);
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
      if (data.reservation) {
        addReservation(data.reservation);
        setCreatedRes(data.reservation);
        await dispatchNotification({
          to: customerEmail,
          eventType: 'booking_request',
          subject: `Booking Request Received (${data.reservation.bookingRef})`,
          details: `${selectedProvider.title} for ${guests} guest(s) on ${checkInDate}. Total: ${formatPkr(
            data.reservation.totalPkr
          )}.`,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGatewayCheckout = async (gateway: PaymentGateway) => {
    if (!createdRes) return;
    setPaymentMessage(null);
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

    markReservationPaid(createdRes.id, gateway, data.transactionRef);
    setCreatedRes((prev) =>
      prev
        ? {
            ...prev,
            status: 'confirmed',
            paymentStatus: gateway === 'pay_at_property' ? 'pending_gateway' : 'paid',
            paymentGateway: gateway,
            transactionRef: data.transactionRef,
          }
        : null
    );
    await dispatchNotification({
      to: createdRes.customerEmail,
      eventType: 'payment_confirmation',
      subject: `Reservation Confirmed (${createdRes.bookingRef})`,
      details: `Reference ${data.transactionRef} via ${gateway}.`,
    });
    setPaymentMessage(data.message);
  };

  const isGatewayConfigured = (id: string) =>
    integrations.find((i) => i.id === id)?.configured ?? false;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-20 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-500">
            Online Booking &amp; Reservations
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--tg-text-primary)] mt-1">
            Reserve across Pakistan
          </h1>
          <p className="text-sm text-[var(--tg-text-muted)] mt-2 max-w-2xl">
            Hotels, resorts, guest houses, tour packages, licensed guides, 4x4 car rentals,
            transport, adventure, camping &amp; heritage dining—with transparent cancellation policies.
          </p>
        </div>

        <select
          value={destFilter}
          onChange={(e) => setDestFilter(e.target.value)}
          aria-label="Filter by destination"
          className="px-4 py-2.5 rounded-2xl surface-card text-xs font-semibold text-[var(--tg-text-primary)] focus:outline-none cursor-pointer"
        >
          <option value="all">All Pakistani Destinations</option>
          {destinations.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.region})
            </option>
          ))}
        </select>
      </div>

      {/* 10 Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setCategoryFilter('all')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'surface-card text-[var(--tg-text-secondary)] hover:border-emerald-500/50'
          }`}
        >
          All Categories ({BOOKING_PROVIDERS.length})
        </button>
        {BOOKING_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setCategoryFilter(cat.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
              categoryFilter === cat.id
                ? 'bg-emerald-600 text-white shadow-md'
                : 'surface-card text-[var(--tg-text-secondary)] hover:border-emerald-500/50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Provider Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProviders.map((prov) => (
          <article
            key={prov.id}
            className="surface-card rounded-3xl overflow-hidden shadow-lg hover:border-emerald-500/40 transition flex flex-col"
          >
            <div className="relative h-48 overflow-hidden">
              <img src={prov.image} alt={prov.title} className="w-full h-full object-cover" />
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
                <p className="text-[11px] text-emerald-300 font-semibold">{prov.providerName}</p>
                <h3 className="text-base font-bold text-white leading-snug">{prov.title}</h3>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-400 font-semibold">
                  <Info className="w-3.5 h-3.5" />
                  <span>
                    {prov.availabilityMode === 'live_provider'
                      ? 'Live Instant Booking'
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
                    setPaymentMessage(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition"
                >
                  Reserve Now
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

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
                      <Users className="w-3 h-3 inline mr-1" /> People (Max {selectedProvider.maxGuests})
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

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white font-bold text-sm cursor-pointer hover:brightness-110 transition"
                >
                  {submitting ? 'Creating Reservation...' : 'Submit Reservation & Proceed to Payment'}
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-[var(--tg-text-primary)]">
                      Reservation Created — Ref: {createdRes.bookingRef}
                    </p>
                    <p className="text-[var(--tg-text-secondary)]">
                      Status: <strong>{createdRes.status.replace('_', ' ')}</strong> • Payment:{' '}
                      <strong>{createdRes.paymentStatus}</strong> • Total:{' '}
                      <strong>{formatPkr(createdRes.totalPkr)}</strong>
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--tg-text-muted)]">
                    Select Secure Payment Method
                  </h3>
                  <p className="text-[11px] text-[var(--tg-text-muted)] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    TripGenie never collects or stores raw card numbers. Hosted provider checkout is
                    activated only when merchant credentials are configured.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      onClick={() => handleGatewayCheckout('easypaisa')}
                      className="p-3.5 rounded-2xl surface-card hover:border-emerald-500 text-left transition cursor-pointer"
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
                          {isGatewayConfigured('easypaisa') ? 'Active' : 'Setup Required'}
                        </span>
                      </div>
                    </button>

                    <button
                      onClick={() => handleGatewayCheckout('jazzcash')}
                      className="p-3.5 rounded-2xl surface-card hover:border-emerald-500 text-left transition cursor-pointer"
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
                          {isGatewayConfigured('jazzcash') ? 'Active' : 'Setup Required'}
                        </span>
                      </div>
                    </button>

                    <button
                      onClick={() => handleGatewayCheckout('bank_card')}
                      className="p-3.5 rounded-2xl surface-card hover:border-emerald-500 text-left transition cursor-pointer"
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
                          {isGatewayConfigured('bank_card') ? 'Active' : 'Setup Required'}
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
                          Available Now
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

                <div className="flex justify-end gap-3">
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

export default function BookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-6 pt-32 pb-20 text-sm text-[var(--tg-text-muted)]">
          Loading TripGenie Pakistan Reservation Engine...
        </div>
      }
    >
      <BookingsContent />
    </Suspense>
  );
}
