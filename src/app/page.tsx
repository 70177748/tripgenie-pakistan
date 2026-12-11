'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  MapPin,
  Calendar,
  Users,
  Star,
  Heart,
  ArrowRight,
  Mountain,
  CheckCircle2,
  Compass,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  BOOKING_CATEGORIES,
  HERO_SCENERY,
  formatPkr,
} from '@/data/pakistanData';
import type { BookingCategory, PakistanDestination, PakistanRegion } from '@/types/pakistan';
import { useTripGenie } from '@/context/TripGenieContext';
import { BookingsEngine } from '@/components/BookingsEngine';

const REGIONS: PakistanRegion[] = [
  'All',
  'Gilgit-Baltistan',
  'Khyber Pakhtunkhwa',
  'Azad Kashmir',
  'Punjab',
  'Sindh',
  'Islamabad',
  'Balochistan',
];

export default function HomePage() {
  const {
    destinations,
    savedDestinationIds,
    toggleSaveDestination,
    addItinerary,
    articles,
    reviews,
  } = useTripGenie();

  const [slideIdx, setSlideIdx] = useState(0);
  const [regionFilter, setRegionFilter] = useState<PakistanRegion>('All');
  const [selectedDestModal, setSelectedDestModal] = useState<PakistanDestination | null>(null);
  const [areaCategoryFilter, setAreaCategoryFilter] = useState<string>('All');
  const [bookingDestFilter, setBookingDestFilter] = useState<string>('all');
  const [bookingCatFilter, setBookingCatFilter] = useState<BookingCategory | 'all'>('all');

  const jumpToBookings = (destId?: string, categoryId?: BookingCategory) => {
    if (destId) setBookingDestFilter(destId);
    if (categoryId) setBookingCatFilter(categoryId);
    document.getElementById('bookings-engine')?.scrollIntoView({ behavior: 'smooth' });
  };

  // AI Quick Trip Generator state
  const [planDestId, setPlanDestId] = useState('hunza');
  const [planDays, setPlanDays] = useState(5);
  const [planTravelers, setPlanTravelers] = useState(2);
  const [planStyle, setPlanStyle] = useState('Boutique');
  const [generatedNote, setGeneratedNote] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SCENERY.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const filteredDestinations = useMemo(() => {
    if (regionFilter === 'All') return destinations;
    return destinations.filter((d) => d.region === regionFilter);
  }, [destinations, regionFilter]);

  const activeRegionBg = useMemo(() => {
    if (regionFilter === 'All') return HERO_SCENERY[0].image;
    const match = destinations.find((d) => d.region === regionFilter);
    return match?.regionBgImage || HERO_SCENERY[0].image;
  }, [destinations, regionFilter]);

  const handleGenerateTrip = (e: React.FormEvent) => {
    e.preventDefault();
    const dest = destinations.find((d) => d.id === planDestId) || destinations[0];
    addItinerary({
      id: `itin-${Date.now()}`,
      title: `${planDays}-Day ${dest.name} (${planStyle})`,
      destinationName: dest.name,
      days: planDays,
      travelers: planTravelers,
      style: planStyle,
      highlights: dest.highlights,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setGeneratedNote(
      `Saved "${planDays}-Day ${dest.name} (${planStyle})" to your Dashboard! Est. budget: ${formatPkr(
        dest.avgDailyPkr * planDays * planTravelers
      )}.`
    );
  };

  const currentHero = HERO_SCENERY[slideIdx];

  return (
    <div>
      {/* Full-Screen Cinematic Pakistan Hero */}
      <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden pt-28 pb-16 px-4 sm:px-6">
        {HERO_SCENERY.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              idx === slideIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <img
              src={slide.image}
              alt={slide.title}
              className="w-full h-full object-cover animate-ken-burns"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/50 to-slate-950/90" />
          </div>
        ))}

        <div className="relative z-10 max-w-7xl mx-auto w-full space-y-8">
          <div className="max-w-3xl space-y-5 animate-fade-up">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold backdrop-blur-md">
              <Mountain className="w-3.5 h-3.5 text-amber-300" />
              Pakistan’s AI Travel Studio &amp; 10-Category Booking Platform
            </span>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.05]">
              Discover the{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-amber-200 to-sky-300">
                soul of Pakistan
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              From Hunza’s emerald valleys and Skardu’s alpine lakes to Lahore’s Mughal heritage—plan
              intelligent routes and reserve verified stays, 4x4s, guides, and expeditions.
            </p>
          </div>

          {/* AI Trip Generator Form */}
          <form
            onSubmit={handleGenerateTrip}
            className="bg-slate-950/75 backdrop-blur-xl border border-white/15 rounded-3xl p-4 sm:p-5 shadow-2xl max-w-5xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
              <div className="lg:col-span-4 bg-white/10 rounded-2xl px-4 py-3 border border-white/10">
                <label className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold flex items-center gap-1 mb-1">
                  <MapPin className="w-3 h-3" /> Destination
                </label>
                <select
                  value={planDestId}
                  onChange={(e) => setPlanDestId(e.target.value)}
                  className="w-full bg-transparent text-white text-sm font-semibold focus:outline-none cursor-pointer"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id} className="bg-slate-900 text-white">
                      {d.name} ({d.region})
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2 bg-white/10 rounded-2xl px-4 py-3 border border-white/10">
                <label className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold flex items-center gap-1 mb-1">
                  <Calendar className="w-3 h-3" /> Days
                </label>
                <select
                  value={planDays}
                  onChange={(e) => setPlanDays(Number(e.target.value))}
                  className="w-full bg-transparent text-white text-sm font-semibold focus:outline-none cursor-pointer"
                >
                  {[3, 4, 5, 7, 10, 14].map((d) => (
                    <option key={d} value={d} className="bg-slate-900 text-white">
                      {d} Days
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2 bg-white/10 rounded-2xl px-4 py-3 border border-white/10">
                <label className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold flex items-center gap-1 mb-1">
                  <Users className="w-3 h-3" /> Travelers
                </label>
                <select
                  value={planTravelers}
                  onChange={(e) => setPlanTravelers(Number(e.target.value))}
                  className="w-full bg-transparent text-white text-sm font-semibold focus:outline-none cursor-pointer"
                >
                  {[1, 2, 3, 4, 6, 8].map((n) => (
                    <option key={n} value={n} className="bg-slate-900 text-white">
                      {n} {n === 1 ? 'Solo' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2 bg-white/10 rounded-2xl px-4 py-3 border border-white/10">
                <label className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold flex items-center gap-1 mb-1">
                  <Star className="w-3 h-3" /> Style
                </label>
                <select
                  value={planStyle}
                  onChange={(e) => setPlanStyle(e.target.value)}
                  className="w-full bg-transparent text-white text-sm font-semibold focus:outline-none cursor-pointer"
                >
                  {['Luxury', 'Boutique', 'Family', 'Adventure'].map((s) => (
                    <option key={s} value={s} className="bg-slate-900 text-white">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <button
                  type="submit"
                  className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-sky-400 hover:brightness-110 text-slate-950 font-extrabold text-sm px-4 flex items-center justify-center gap-1.5 shadow-xl cursor-pointer transition"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Plan Trip</span>
                </button>
              </div>
            </div>

            {generatedNote && (
              <div className="mt-3 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  {generatedNote}
                </span>
                <div className="flex items-center gap-3">
                  <Link href="/dashboard" className="underline font-bold text-white">
                    View in Dashboard
                  </Link>
                  <Link
                    href={`/bookings?dest=${planDestId}`}
                    className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold"
                  >
                    Book Now
                  </Link>
                </div>
              </div>
            )}
          </form>

          {/* Bottom Hero Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/bookings"
                className="px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition"
              >
                <span>Reserve Hotels, Tours &amp; 4x4s</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#destinations"
                className="px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm backdrop-blur-md border border-white/20 transition"
              >
                Explore Regions
              </a>
            </div>

            <div className="flex items-center gap-3 bg-slate-950/65 backdrop-blur-md px-4 py-2 rounded-full border border-white/15">
              <div className="text-right">
                <p className="text-xs font-bold text-white">{currentHero.title}</p>
                <p className="text-[11px] text-emerald-300">{currentHero.region}</p>
              </div>
              <div className="flex gap-1.5">
                {HERO_SCENERY.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Show ${s.title}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === slideIdx ? 'w-6 bg-amber-400' : 'w-1.5 bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10-Category Reservation Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 relative z-20">
        <div className="glass-panel rounded-3xl p-5 sm:p-6 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-500">
                10-Category Online Booking Suite
              </h2>
              <p className="text-xs text-[var(--tg-text-muted)]">
                Transparent PKR pricing, cancellation policies &amp; Easypaisa / JazzCash / Card checkout
              </p>
            </div>
            <Link
              href="/bookings"
              className="text-xs font-bold text-amber-500 hover:underline flex items-center gap-1"
            >
              Open Full Booking Engine <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {BOOKING_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => jumpToBookings(undefined, cat.id)}
                className="p-3 rounded-2xl border border-[var(--tg-border)] hover:border-emerald-500/60 hover:bg-emerald-500/10 transition group text-left cursor-pointer"
              >
                <p className="text-xs font-bold text-[var(--tg-text-primary)] group-hover:text-emerald-500">
                  {cat.label}
                </p>
                <p className="text-[11px] text-[var(--tg-text-muted)] mt-0.5 line-clamp-1">
                  {cat.shortDesc}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Region-Specific Destination Explorer */}
      <section id="destinations" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        {/* Region Backdrop Banner */}
        <div className="relative rounded-3xl overflow-hidden border border-[var(--tg-border)] min-h-[180px] flex items-end p-6 sm:p-8">
          <img
            src={activeRegionBg}
            alt={regionFilter}
            className="absolute inset-0 w-full h-full object-cover transition-all duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/40" />
          <div className="relative z-10 w-full flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
                <Compass className="w-4 h-4" /> Explore by Region
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-1">
                {regionFilter === 'All' ? 'All Pakistani Regions' : regionFilter}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {REGIONS.map((reg) => (
                <button
                  key={reg}
                  onClick={() => setRegionFilter(reg)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    regionFilter === reg
                      ? 'bg-emerald-500 text-white shadow-lg'
                      : 'bg-white/15 text-white hover:bg-white/25 backdrop-blur-md'
                  }`}
                >
                  {reg}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Destinations Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredDestinations.map((dest) => {
            const isSaved = savedDestinationIds.includes(dest.id);
            return (
              <article
                key={dest.id}
                className="surface-card rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl hover:border-emerald-500/40 transition-all flex flex-col group"
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={dest.heroImage}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                  <div className="absolute top-3 left-3 right-3 flex justify-between items-center">
                    <span className="px-2.5 py-1 rounded-full bg-slate-950/70 backdrop-blur-md text-[10px] font-bold text-emerald-300 border border-white/15">
                      {dest.region}
                    </span>
                    <button
                      onClick={() => toggleSaveDestination(dest.id)}
                      aria-label={`Save ${dest.name}`}
                      className="w-8 h-8 rounded-full bg-slate-950/70 backdrop-blur-md flex items-center justify-center border border-white/15 cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isSaved ? 'fill-rose-500 text-rose-500' : 'text-white'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-white">{dest.name}</h3>
                      <span className="flex items-center gap-1 text-xs font-bold text-amber-300">
                        <Star className="w-3.5 h-3.5 fill-amber-300" /> {dest.rating}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      {dest.elevation} • Best: {dest.bestMonths}
                    </p>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-2.5">
                    <p className="text-xs text-[var(--tg-text-secondary)] leading-relaxed">
                      {dest.tagline}
                    </p>
                    {dest.areas && dest.areas.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {dest.areas.slice(0, 3).map((area) => (
                          <span
                            key={area.name}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-medium"
                          >
                            {area.name}
                          </span>
                        ))}
                        {dest.areas.length > 3 && (
                          <button
                            onClick={() => setSelectedDestModal(dest)}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 font-semibold cursor-pointer hover:underline"
                          >
                            +{dest.areas.length - 3} areas
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="pt-3 border-t border-[var(--tg-border)] flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] text-[var(--tg-text-muted)] block">Est. Daily</span>
                      <span className="text-sm font-extrabold text-[var(--tg-text-primary)]">
                        {formatPkr(dest.avgDailyPkr)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setSelectedDestModal(dest)}
                        className="px-3 py-2 rounded-xl surface-card hover:border-emerald-500/50 text-xs font-semibold text-[var(--tg-text-primary)] cursor-pointer transition"
                      >
                        Areas
                      </button>
                      <button
                        onClick={() => jumpToBookings(dest.id)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer"
                      >
                        Reserve
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Combined 10-Category Online Booking & Reservation Engine */}
      <BookingsEngine
        embedded
        externalDestFilter={bookingDestFilter}
        externalCategoryFilter={bookingCatFilter}
      />

      {/* Travel Articles & Verified Reviews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-2xl font-extrabold text-[var(--tg-text-primary)]">
            Pakistan Travel Dispatches
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {articles
              .filter((a) => a.status === 'published')
              .map((art) => (
                <article key={art.id} className="surface-card rounded-2xl overflow-hidden">
                  <img src={art.image} alt={art.title} className="w-full h-36 object-cover" />
                  <div className="p-4 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                      {art.region} • {art.publishedAt}
                    </span>
                    <h3 className="text-sm font-bold text-[var(--tg-text-primary)]">{art.title}</h3>
                    <p className="text-xs text-[var(--tg-text-muted)]">{art.excerpt}</p>
                  </div>
                </article>
              ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-2xl font-extrabold text-[var(--tg-text-primary)]">
            Traveler Reviews
          </h2>
          <div className="space-y-3">
            {reviews
              .filter((r) => r.status === 'approved')
              .map((rev) => (
                <div key={rev.id} className="surface-card rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--tg-text-primary)]">
                      {rev.authorName}
                    </span>
                    <span className="text-xs font-bold text-amber-500 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-500" /> {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-xs text-[var(--tg-text-secondary)]">“{rev.comment}”</p>
                  <p className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Trip • {rev.destinationName}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* Destination Areas & Details Modal */}
      {selectedDestModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedDestModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl my-8 animate-fade-up"
          >
            <div className="relative h-56">
              <img
                src={selectedDestModal.heroImage}
                alt={selectedDestModal.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
              <button
                onClick={() => setSelectedDestModal(null)}
                aria-label="Close areas modal"
                className="absolute top-4 right-4 p-2 rounded-full bg-slate-950/70 text-white border border-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-6 right-6">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  {selectedDestModal.region} • {selectedDestModal.elevation}
                </span>
                <h3 className="text-2xl font-extrabold text-white">{selectedDestModal.name}</h3>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <p className="text-xs sm:text-sm text-[var(--tg-text-secondary)] leading-relaxed">
                {selectedDestModal.description}
              </p>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                    Areas, Malls, Food Points, Hotels &amp; Parks in {selectedDestModal.name}
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {['All', 'Mall', 'Food', 'Hotel', 'Park', 'Heritage'].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setAreaCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition ${
                          areaCategoryFilter === cat
                            ? 'bg-emerald-600 text-white'
                            : 'surface-card text-[var(--tg-text-secondary)]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                  {selectedDestModal.areas
                    .filter((a) =>
                      areaCategoryFilter === 'All'
                        ? true
                        : areaCategoryFilter === 'Food'
                        ? a.type.includes('Food') || a.type.includes('Restaurant')
                        : a.type.toLowerCase().includes(areaCategoryFilter.toLowerCase())
                    )
                    .map((area) => (
                      <div
                        key={area.name}
                        className="surface-card rounded-2xl p-3.5 space-y-1 border border-[var(--tg-border)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--tg-text-primary)]">
                            {area.name}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-semibold shrink-0">
                            {area.type}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--tg-text-muted)] leading-relaxed">
                          {area.description}
                        </p>
                      </div>
                    ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--tg-border)]">
                <span className="text-xs text-[var(--tg-text-muted)]">
                  Best Months: <strong className="text-[var(--tg-text-primary)]">{selectedDestModal.bestMonths}</strong>
                </span>
                <Link
                  href={`/bookings?dest=${selectedDestModal.id}`}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  Reserve in {selectedDestModal.name}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
