'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  BOOKING_PROVIDERS,
  INITIAL_ARTICLES,
  INITIAL_REVIEWS,
  PAKISTAN_DESTINATIONS,
} from '@/data/pakistanData';
import type {
  AppUser,
  BookingStatus,
  CustomerReview,
  PakistanDestination,
  PaymentGateway,
  ReservationRecord,
  TravelArticle,
} from '@/types/pakistan';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export interface NotificationLog {
  id: string;
  to: string;
  eventType: string;
  subject: string;
  mode: string;
  timestamp: string;
}

export interface SavedItinerary {
  id: string;
  title: string;
  destinationName: string;
  days: number;
  travelers: number;
  style: string;
  highlights: string[];
  createdAt: string;
}

interface TripGenieContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  user: AppUser | null;
  login: (user: AppUser) => void;
  logout: () => void;
  destinations: PakistanDestination[];
  addDestination: (dest: PakistanDestination) => void;
  deleteDestination: (id: string) => void;
  reservations: ReservationRecord[];
  addReservation: (res: ReservationRecord) => void;
  cancelReservation: (id: string) => void;
  updateReservationStatus: (id: string, status: BookingStatus) => void;
  markReservationPaid: (id: string, gateway: PaymentGateway, transactionRef: string) => void;
  savedDestinationIds: string[];
  toggleSaveDestination: (id: string) => void;
  savedItineraries: SavedItinerary[];
  addItinerary: (it: SavedItinerary) => void;
  deleteItinerary: (id: string) => void;
  articles: TravelArticle[];
  addArticle: (art: TravelArticle) => void;
  reviews: CustomerReview[];
  toggleReviewApproval: (id: string) => void;
  notifications: NotificationLog[];
  dispatchNotification: (payload: {
    to: string;
    eventType: string;
    subject: string;
    details?: string;
  }) => Promise<void>;
  providersCount: number;
}

const TripGenieContext = createContext<TripGenieContextValue | null>(null);

const SEED_RESERVATIONS: ReservationRecord[] = [
  {
    id: 'res-seed-1',
    bookingRef: 'TGP-2026-4812',
    userId: 'demo-customer',
    customerName: 'Sara Ahmed',
    customerEmail: 'sara@tripgenie.pk',
    customerPhone: '+92 300 5551234',
    category: 'resort',
    providerId: 'prov-resort-hunza',
    providerTitle: 'Luxus Attabad Lake Resort — Infinity Suite',
    providerName: 'Luxus Hunza',
    destinationName: 'Hunza Valley',
    checkInDate: '2026-12-22',
    checkOutDate: '2026-12-25',
    guests: 2,
    nightsOrUnits: 3,
    subtotalPkr: 145500,
    serviceFeePkr: 5820,
    taxPkr: 7275,
    totalPkr: 158595,
    status: 'confirmed',
    paymentStatus: 'paid',
    paymentGateway: 'easypaisa',
    transactionRef: 'TXN-EP-902184',
    cancellationPolicy: 'Free rescheduling or cancellation up to 72 hours before arrival.',
    refundPolicy: 'Full refund minus 3% gateway processing fee if cancelled 72h prior.',
    createdAt: '2026-12-08T10:15:00Z',
  },
];

export const TripGenieProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [user, setUser] = useState<AppUser | null>(null);
  const [destinations, setDestinations] = useState<PakistanDestination[]>(PAKISTAN_DESTINATIONS);
  const [reservations, setReservations] = useState<ReservationRecord[]>(SEED_RESERVATIONS);
  const [savedDestinationIds, setSavedDestinationIds] = useState<string[]>(['hunza', 'skardu']);
  const [savedItineraries, setSavedItineraries] = useState<SavedItinerary[]>([
    {
      id: 'itin-seed-1',
      title: '5-Day Hunza & Attabad Spring Escape',
      destinationName: 'Hunza Valley',
      days: 5,
      travelers: 2,
      style: 'Luxury',
      highlights: ['Baltit Fort', 'Attabad Lake Boating', 'Passu Cones', 'Eagle’s Nest Sunrise'],
      createdAt: '2026-12-05',
    },
  ]);
  const [articles, setArticles] = useState<TravelArticle[]>(INITIAL_ARTICLES);
  const [reviews, setReviews] = useState<CustomerReview[]>(INITIAL_REVIEWS);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('tgp_theme') as 'dark' | 'light' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
    }

    const savedUser = localStorage.getItem('tgp_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        // ignore invalid stored user
      }
    }

    const savedRes = localStorage.getItem('tgp_reservations');
    if (savedRes) {
      try {
        setReservations(JSON.parse(savedRes));
      } catch {
        // ignore
      }
    }

    const savedDest = localStorage.getItem('tgp_saved_dests');
    if (savedDest) {
      try {
        setSavedDestinationIds(JSON.parse(savedDest));
      } catch {
        // ignore
      }
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('tgp_theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  const login = (u: AppUser) => {
    setUser(u);
    localStorage.setItem('tgp_user', JSON.stringify(u));
  };

  const logout = async () => {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      await sb.auth.signOut();
    }
    setUser(null);
    localStorage.removeItem('tgp_user');
  };

  const addDestination = (dest: PakistanDestination) => {
    setDestinations((prev) => [dest, ...prev]);
  };

  const deleteDestination = (id: string) => {
    setDestinations((prev) => prev.filter((d) => d.id !== id));
  };

  const persistReservations = (next: ReservationRecord[]) => {
    setReservations(next);
    localStorage.setItem('tgp_reservations', JSON.stringify(next));
  };

  const addReservation = (res: ReservationRecord) => {
    persistReservations([res, ...reservations]);
  };

  const cancelReservation = (id: string) => {
    const next = reservations.map((r) =>
      r.id === id
        ? {
            ...r,
            status: 'cancelled' as BookingStatus,
            paymentStatus: r.paymentStatus === 'paid' ? ('refunded' as const) : r.paymentStatus,
          }
        : r
    );
    persistReservations(next);
  };

  const updateReservationStatus = (id: string, status: BookingStatus) => {
    const next = reservations.map((r) => (r.id === id ? { ...r, status } : r));
    persistReservations(next);
  };

  const markReservationPaid = (
    id: string,
    gateway: PaymentGateway,
    transactionRef: string
  ) => {
    const next = reservations.map((r) =>
      r.id === id
        ? {
            ...r,
            paymentStatus: gateway === 'pay_at_property' ? ('pending_gateway' as const) : ('paid' as const),
            status: 'confirmed' as BookingStatus,
            paymentGateway: gateway,
            transactionRef,
          }
        : r
    );
    persistReservations(next);
  };

  const toggleSaveDestination = (id: string) => {
    const next = savedDestinationIds.includes(id)
      ? savedDestinationIds.filter((x) => x !== id)
      : [...savedDestinationIds, id];
    setSavedDestinationIds(next);
    localStorage.setItem('tgp_saved_dests', JSON.stringify(next));
  };

  const addItinerary = (it: SavedItinerary) => {
    setSavedItineraries((prev) => [it, ...prev]);
  };

  const deleteItinerary = (id: string) => {
    setSavedItineraries((prev) => prev.filter((i) => i.id !== id));
  };

  const addArticle = (art: TravelArticle) => {
    setArticles((prev) => [art, ...prev]);
  };

  const toggleReviewApproval = (id: string) => {
    setReviews((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: r.status === 'approved' ? 'pending' : 'approved' } : r
      )
    );
  };

  const dispatchNotification = async (payload: {
    to: string;
    eventType: string;
    subject: string;
    details?: string;
  }) => {
    try {
      const res = await fetch('/api/notifications/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          to: payload.to,
          eventType: payload.eventType,
          subject: payload.subject,
          mode: data.mode || 'logged',
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    } catch {
      // ignore non-blocking notification error
    }
  };

  return (
    <TripGenieContext.Provider
      value={{
        theme,
        toggleTheme,
        user,
        login,
        logout,
        destinations,
        addDestination,
        deleteDestination,
        reservations,
        addReservation,
        cancelReservation,
        updateReservationStatus,
        markReservationPaid,
        savedDestinationIds,
        toggleSaveDestination,
        savedItineraries,
        addItinerary,
        deleteItinerary,
        articles,
        addArticle,
        reviews,
        toggleReviewApproval,
        notifications,
        dispatchNotification,
        providersCount: BOOKING_PROVIDERS.length,
      }}
    >
      {children}
    </TripGenieContext.Provider>
  );
};

export function useTripGenie() {
  const ctx = useContext(TripGenieContext);
  if (!ctx) throw new Error('useTripGenie must be used inside TripGenieProvider');
  return ctx;
}
