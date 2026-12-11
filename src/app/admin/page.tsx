'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  BarChart3,
  MapPin,
  CalendarCheck,
  CreditCard,
  FileText,
  Star,
  PlugZap,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useTripGenie } from '@/context/TripGenieContext';
import { formatPkr } from '@/data/pakistanData';
import type { BookingStatus, PakistanRegion } from '@/types/pakistan';
import type { IntegrationItem } from '@/lib/integrations';

export default function AdminDashboardPage() {
  const {
    user,
    destinations,
    addDestination,
    deleteDestination,
    reservations,
    updateReservationStatus,
    articles,
    addArticle,
    reviews,
    toggleReviewApproval,
    providersCount,
    dispatchNotification,
  } = useTripGenie();

  const [tab, setTab] = useState<'analytics' | 'destinations' | 'reservations' | 'content' | 'integrations'>('analytics');
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);

  // New Destination form
  const [destName, setDestName] = useState('');
  const [destRegion, setDestRegion] = useState<Exclude<PakistanRegion, 'All'>>('Gilgit-Baltistan');
  const [destTagline, setDestTagline] = useState('');
  const [destImage, setDestImage] = useState(
    'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80'
  );
  const [destCost, setDestCost] = useState(22000);

  // New Article form
  const [artTitle, setArtTitle] = useState('');
  const [artRegion, setArtRegion] = useState('Gilgit-Baltistan');
  const [artExcerpt, setArtExcerpt] = useState('');

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setIntegrations(d.integrations || []))
      .catch(() => {});
  }, []);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 pt-36 pb-20 text-center space-y-5">
        <div className="glass-panel rounded-3xl p-8 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-500 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--tg-text-primary)]">
            Authorized Administrators Only
          </h1>
          <p className="text-xs text-[var(--tg-text-muted)] leading-relaxed">
            This portal is restricted to verified TripGenie Pakistan administrators. Sign in with
            an admin role to manage destinations, providers, reservations, payments, and articles.
          </p>
          <Link
            href="/auth"
            className="inline-block px-6 py-3 rounded-xl bg-emerald-600 text-white text-xs font-bold"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  const totalRevenue = reservations
    .filter((r) => r.status !== 'cancelled' && r.status !== 'refunded')
    .reduce((sum, r) => sum + r.totalPkr, 0);

  const handleAddDestination = (e: React.FormEvent) => {
    e.preventDefault();
    if (!destName.trim()) return;
    addDestination({
      id: `dest-${Date.now()}`,
      name: destName.trim(),
      region: destRegion,
      tagline: destTagline || `Curated alpine & heritage gateway in ${destRegion}`,
      description: destTagline || `Explore ${destName} with TripGenie Pakistan.`,
      heroImage: destImage,
      regionBgImage: destImage,
      elevation: '2,100 m',
      bestMonths: 'Apr – Oct',
      avgDailyPkr: destCost,
      rating: 4.9,
      highlights: ['Scenic Viewpoints', 'Local Cuisine', 'Guided Tours'],
      areas: [],
      lat: 35.5,
      lng: 74.5,
    });
    setDestName('');
    setDestTagline('');
  };

  const handlePublishArticle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!artTitle.trim()) return;
    addArticle({
      id: `art-${Date.now()}`,
      title: artTitle.trim(),
      region: artRegion,
      excerpt: artExcerpt || 'Curated regional travel dispatch by TripGenie Pakistan.',
      image:
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=800&q=80',
      author: user.name,
      publishedAt: new Date().toISOString().slice(0, 10),
      status: 'published',
    });
    setArtTitle('');
    setArtExcerpt('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-20 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-500">
            Admin Control Center
          </span>
          <h1 className="text-3xl font-extrabold text-[var(--tg-text-primary)] mt-1">
            TripGenie Pakistan Operations
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
            { id: 'destinations', label: 'Destinations', icon: <MapPin className="w-3.5 h-3.5" /> },
            { id: 'reservations', label: 'Reservations', icon: <CalendarCheck className="w-3.5 h-3.5" /> },
            { id: 'content', label: 'Articles & Reviews', icon: <FileText className="w-3.5 h-3.5" /> },
            { id: 'integrations', label: 'API & Gateways', icon: <PlugZap className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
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
      </div>

      {/* Analytics Overview */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-card rounded-2xl p-5">
              <span className="text-xs text-[var(--tg-text-muted)]">Booking Volume</span>
              <p className="text-2xl font-extrabold text-emerald-500 mt-1">
                {formatPkr(totalRevenue)}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-5">
              <span className="text-xs text-[var(--tg-text-muted)]">Total Reservations</span>
              <p className="text-2xl font-extrabold text-[var(--tg-text-primary)] mt-1">
                {reservations.length}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-5">
              <span className="text-xs text-[var(--tg-text-muted)]">Active Destinations</span>
              <p className="text-2xl font-extrabold text-amber-500 mt-1">
                {destinations.length}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-5">
              <span className="text-xs text-[var(--tg-text-muted)]">Verified Providers</span>
              <p className="text-2xl font-extrabold text-sky-500 mt-1">{providersCount}</p>
            </div>
          </div>

          <div className="surface-card rounded-3xl p-6 space-y-3">
            <h2 className="text-base font-bold text-[var(--tg-text-primary)] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-500" /> Recent Payment Records
            </h2>
            <div className="space-y-2">
              {reservations.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-[var(--tg-border)] text-xs"
                >
                  <div>
                    <span className="font-bold text-emerald-500">{r.bookingRef}</span> —{' '}
                    <span className="text-[var(--tg-text-primary)]">{r.customerName}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[var(--tg-text-muted)]">{r.paymentGateway || 'Unpaid'}</span>
                    <span className="font-bold text-[var(--tg-text-primary)]">
                      {formatPkr(r.totalPkr)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-bold uppercase text-[10px]">
                      {r.paymentStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Destinations CRUD */}
      {tab === 'destinations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddDestination}
            className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-3 h-fit"
          >
            <h2 className="text-base font-extrabold text-[var(--tg-text-primary)] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-500" /> Add Destination
            </h2>
            <input
              type="text"
              required
              placeholder="Destination Name (e.g. Chitral & Kalash)"
              value={destName}
              onChange={(e) => setDestName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
            />
            <select
              value={destRegion}
              onChange={(e) => setDestRegion(e.target.value as Exclude<PakistanRegion, 'All'>)}
              className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
            >
              {[
                'Gilgit-Baltistan',
                'Khyber Pakhtunkhwa',
                'Azad Kashmir',
                'Punjab',
                'Sindh',
                'Islamabad',
                'Balochistan',
              ].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Tagline"
              value={destTagline}
              onChange={(e) => setDestTagline(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
            />
            <input
              type="url"
              placeholder="Destination Image URL"
              value={destImage}
              onChange={(e) => setDestImage(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
            />
            <input
              type="number"
              value={destCost}
              onChange={(e) => setDestCost(Number(e.target.value))}
              placeholder="Avg Daily Budget (PKR)"
              className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Publish Destination
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {destinations.map((d) => (
              <div
                key={d.id}
                className="surface-card rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <img src={d.heroImage} alt={d.name} className="w-14 h-14 rounded-xl object-cover" />
                  <div>
                    <h3 className="text-sm font-bold text-[var(--tg-text-primary)]">{d.name}</h3>
                    <p className="text-xs text-[var(--tg-text-muted)]">
                      {d.region} • {formatPkr(d.avgDailyPkr)}/day
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => deleteDestination(d.id)}
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  aria-label={`Delete ${d.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reservations Management */}
      {tab === 'reservations' && (
        <div className="space-y-3">
          {reservations.map((r) => (
            <div
              key={r.id}
              className="surface-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div>
                <span className="text-xs font-extrabold text-emerald-500">{r.bookingRef}</span>
                <h3 className="text-sm font-bold text-[var(--tg-text-primary)]">{r.providerTitle}</h3>
                <p className="text-xs text-[var(--tg-text-muted)]">
                  {r.customerName} ({r.customerEmail}) • {r.checkInDate} • {formatPkr(r.totalPkr)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={r.status}
                  onChange={async (e) => {
                    const nextStatus = e.target.value as BookingStatus;
                    updateReservationStatus(r.id, nextStatus);
                    await dispatchNotification({
                      to: r.customerEmail,
                      eventType:
                        nextStatus === 'confirmed'
                          ? 'booking_confirmation'
                          : 'cancellation_update',
                      subject: `Booking ${r.bookingRef} Status: ${nextStatus.toUpperCase()}`,
                      details: `Your booking for ${r.providerTitle} is now ${nextStatus}.`,
                    });
                  }}
                  className="px-3 py-2 rounded-xl surface-card text-xs font-bold text-[var(--tg-text-primary)]"
                >
                  <option value="pending_request">Pending Request</option>
                  <option value="awaiting_payment">Awaiting Payment</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Articles & Reviews */}
      {tab === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handlePublishArticle} className="surface-card rounded-3xl p-6 space-y-3">
            <h2 className="text-base font-extrabold text-[var(--tg-text-primary)]">
              Publish Travel Article ({articles.length})
            </h2>
            <input
              type="text"
              required
              placeholder="Article Title"
              value={artTitle}
              onChange={(e) => setArtTitle(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
            />
            <input
              type="text"
              placeholder="Region"
              value={artRegion}
              onChange={(e) => setArtRegion(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
            />
            <textarea
              rows={2}
              placeholder="Short Excerpt"
              value={artExcerpt}
              onChange={(e) => setArtExcerpt(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl surface-card text-xs text-[var(--tg-text-primary)]"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Publish Article
            </button>
          </form>

          <div className="surface-card rounded-3xl p-6 space-y-3">
            <h2 className="text-base font-extrabold text-[var(--tg-text-primary)]">
              Moderate Traveler Reviews ({reviews.length})
            </h2>
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-3.5 rounded-xl border border-[var(--tg-border)] flex items-center justify-between gap-3"
              >
                <div className="text-xs">
                  <p className="font-bold text-[var(--tg-text-primary)]">
                    {rev.authorName} • <Star className="w-3 h-3 inline text-amber-500" />{' '}
                    {rev.rating}
                  </p>
                  <p className="text-[var(--tg-text-muted)]">{rev.comment}</p>
                </div>
                <button
                  onClick={() => toggleReviewApproval(rev.id)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    rev.status === 'approved'
                      ? 'bg-emerald-500/20 text-emerald-500'
                      : 'bg-amber-500/20 text-amber-500'
                  }`}
                >
                  {rev.status}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Integration & Credential Setup Status */}
      {tab === 'integrations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {integrations.map((item) => (
            <div key={item.id} className="surface-card rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                  {item.category}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    item.configured
                      ? 'bg-emerald-500/20 text-emerald-500'
                      : 'bg-amber-500/20 text-amber-500'
                  }`}
                >
                  {item.configured ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" /> Setup Required
                    </>
                  )}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-[var(--tg-text-primary)]">{item.name}</h3>
              <p className="text-xs text-[var(--tg-text-secondary)]">{item.note}</p>
              <div className="pt-1 flex flex-wrap gap-1.5">
                {item.requiredEnvVars.map((env) => (
                  <code
                    key={env}
                    className="text-[10px] px-2 py-0.5 rounded bg-slate-900/50 text-sky-400 border border-[var(--tg-border)]"
                  >
                    {env}
                  </code>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
