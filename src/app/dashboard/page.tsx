'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  CreditCard,
  Download,
  Heart,
  Map,
  Trash2,
  User,
  LogOut,
  XCircle,
  CheckCircle2,
  Bell,
} from 'lucide-react';
import { useTripGenie } from '@/context/TripGenieContext';
import { formatPkr } from '@/data/pakistanData';
import type { ReservationRecord } from '@/types/pakistan';

export default function UserDashboardPage() {
  const {
    user,
    login,
    logout,
    reservations,
    cancelReservation,
    destinations,
    savedDestinationIds,
    toggleSaveDestination,
    savedItineraries,
    deleteItinerary,
    notifications,
    dispatchNotification,
  } = useTripGenie();

  const [tab, setTab] = useState<'reservations' | 'payments' | 'saved' | 'profile'>('reservations');
  const [profileName, setProfileName] = useState(user?.name || 'Guest Traveler');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '+92 300 5551234');
  const [profileCity, setProfileCity] = useState(user?.city || 'Islamabad');
  const [profileSavedMsg, setProfileSavedMsg] = useState(false);

  const downloadReceipt = (res: ReservationRecord) => {
    const content = [
      '========================================',
      '        TRIPGENIE PAKISTAN RECEIPT      ',
      '========================================',
      `Booking Reference : ${res.bookingRef}`,
      `Date Issued       : ${new Date().toLocaleDateString()}`,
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

  const handleCancel = async (res: ReservationRecord) => {
    cancelReservation(res.id);
    await dispatchNotification({
      to: res.customerEmail,
      eventType: 'cancellation_update',
      subject: `Booking Cancelled (${res.bookingRef})`,
      details: `Your reservation for ${res.providerTitle} has been cancelled. Refund policy applies.`,
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    login({
      ...user,
      name: profileName,
      phone: profilePhone,
      city: profileCity,
      avatarInitials: profileName.slice(0, 2).toUpperCase(),
    });
    setProfileSavedMsg(true);
    setTimeout(() => setProfileSavedMsg(false), 3000);
  };

  const savedDestinations = destinations.filter((d) => savedDestinationIds.includes(d.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-20 space-y-8">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-sky-500 text-white font-extrabold text-lg flex items-center justify-center shadow-lg">
            {user?.avatarInitials || 'TG'}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--tg-text-primary)]">
              {user ? `Welcome back, ${user.name}` : 'Traveler Dashboard'}
            </h1>
            <p className="text-xs text-[var(--tg-text-muted)]">
              {user
                ? `${user.email} • ${user.city}, Pakistan`
                : 'Sign in to sync reservations & receipts across devices.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/bookings"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
          >
            + New Reservation
          </Link>
          {user ? (
            <button
              onClick={logout}
              className="px-4 py-2.5 rounded-xl surface-card text-xs font-semibold text-rose-500 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          ) : (
            <Link
              href="/auth"
              className="px-4 py-2.5 rounded-xl surface-card text-xs font-bold text-[var(--tg-text-primary)]"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'reservations', label: 'Reservations', icon: <CalendarCheck className="w-4 h-4" /> },
          { id: 'payments', label: 'Payments & Receipts', icon: <CreditCard className="w-4 h-4" /> },
          { id: 'saved', label: 'Saved Trips & Places', icon: <Heart className="w-4 h-4" /> },
          { id: 'profile', label: 'Account & Alerts', icon: <User className="w-4 h-4" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              tab === t.id
                ? 'bg-emerald-600 text-white'
                : 'surface-card text-[var(--tg-text-secondary)]'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Reservations Tab */}
      {tab === 'reservations' && (
        <div className="space-y-4">
          {reservations.length === 0 ? (
            <div className="surface-card rounded-3xl p-10 text-center space-y-3">
              <p className="text-sm text-[var(--tg-text-muted)]">No reservations yet.</p>
              <Link
                href="/bookings"
                className="inline-block px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Explore 10 Booking Categories
              </Link>
            </div>
          ) : (
            reservations.map((res) => (
              <div
                key={res.id}
                className="surface-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-emerald-500">{res.bookingRef}</span>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 font-bold">
                      {res.status.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-bold">
                      {res.paymentStatus}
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
                      {res.paymentGateway || 'Gateway pending'}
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
                      onClick={() => handleCancel(res)}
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

      {/* Payments Tab */}
      {tab === 'payments' && (
        <div className="surface-card rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--tg-border)] text-[var(--tg-text-muted)] uppercase">
                <tr>
                  <th className="p-4">Booking Ref</th>
                  <th className="p-4">Service</th>
                  <th className="p-4">Gateway</th>
                  <th className="p-4">Transaction Ref</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--tg-border)]">
                {reservations.map((r) => (
                  <tr key={r.id}>
                    <td className="p-4 font-bold text-emerald-500">{r.bookingRef}</td>
                    <td className="p-4 text-[var(--tg-text-primary)]">{r.providerTitle}</td>
                    <td className="p-4 text-[var(--tg-text-secondary)]">
                      {r.paymentGateway || '—'}
                    </td>
                    <td className="p-4 font-mono text-[var(--tg-text-muted)]">
                      {r.transactionRef || 'Pending'}
                    </td>
                    <td className="p-4 font-bold text-[var(--tg-text-primary)]">
                      {formatPkr(r.totalPkr)}
                    </td>
                    <td className="p-4 uppercase font-bold text-amber-500">{r.paymentStatus}</td>
                    <td className="p-4">
                      <button
                        onClick={() => downloadReceipt(r)}
                        className="text-emerald-500 hover:underline font-bold cursor-pointer"
                      >
                        Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Saved Destinations & Itineraries */}
      {tab === 'saved' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold text-[var(--tg-text-primary)] flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-500" /> Saved Destinations ({savedDestinations.length})
            </h2>
            <div className="space-y-3">
              {savedDestinations.map((d) => (
                <div
                  key={d.id}
                  className="surface-card rounded-2xl p-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={d.heroImage}
                      alt={d.name}
                      className="w-16 h-16 rounded-xl object-cover"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-[var(--tg-text-primary)]">{d.name}</h3>
                      <p className="text-xs text-[var(--tg-text-muted)]">{d.region}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/bookings?dest=${d.id}`}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                    >
                      Book
                    </Link>
                    <button
                      onClick={() => toggleSaveDestination(d.id)}
                      className="p-2 text-rose-500 cursor-pointer"
                      aria-label="Remove saved destination"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-extrabold text-[var(--tg-text-primary)] flex items-center gap-2">
              <Map className="w-4 h-4 text-emerald-500" /> Saved Itineraries ({savedItineraries.length})
            </h2>
            <div className="space-y-3">
              {savedItineraries.map((it) => (
                <div key={it.id} className="surface-card rounded-2xl p-4 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--tg-text-primary)]">{it.title}</h3>
                      <p className="text-xs text-[var(--tg-text-muted)]">
                        {it.destinationName} • {it.days} Days • {it.travelers} Guests • {it.style}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteItinerary(it.id)}
                      className="text-rose-500 cursor-pointer"
                      aria-label="Delete itinerary"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {it.highlights.map((h) => (
                      <span
                        key={h}
                        className="text-[10px] px-2 py-0.5 rounded-full border border-[var(--tg-border)] text-[var(--tg-text-secondary)]"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Profile & Notifications Tab */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveProfile} className="surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[var(--tg-text-primary)]">
              Profile Information
            </h2>
            {!user ? (
              <p className="text-xs text-[var(--tg-text-muted)]">
                Please <Link href="/auth" className="text-emerald-500 underline font-bold">sign in</Link> to update your profile.
              </p>
            ) : (
              <>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                  placeholder="Full Name"
                />
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                  placeholder="Phone"
                />
                <input
                  type="text"
                  value={profileCity}
                  onChange={(e) => setProfileCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
                  placeholder="City"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Save Profile
                </button>
                {profileSavedMsg && (
                  <p className="text-xs text-emerald-500 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Profile updated!
                  </p>
                )}
              </>
            )}
          </form>

          <div className="surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[var(--tg-text-primary)] flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-500" /> Email Notification Activity
            </h2>
            {notifications.length === 0 ? (
              <p className="text-xs text-[var(--tg-text-muted)]">
                Email notifications for registration, booking requests, confirmations, payments,
                cancellations, and trip reminders will appear here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-xl border border-[var(--tg-border)] text-xs space-y-1"
                  >
                    <div className="flex justify-between">
                      <span className="font-bold text-emerald-500">{n.eventType}</span>
                      <span className="text-[10px] text-[var(--tg-text-muted)]">{n.mode}</span>
                    </div>
                    <p className="font-semibold text-[var(--tg-text-primary)]">{n.subject}</p>
                    <p className="text-[11px] text-[var(--tg-text-muted)]">To: {n.to}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
