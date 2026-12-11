export type PakistanRegion =
  | 'All'
  | 'Gilgit-Baltistan'
  | 'Khyber Pakhtunkhwa'
  | 'Punjab'
  | 'Sindh'
  | 'Azad Kashmir'
  | 'Islamabad'
  | 'Balochistan';

export type BookingCategory =
  | 'hotel'
  | 'resort'
  | 'guest_house'
  | 'tour_package'
  | 'tourist_guide'
  | 'car_rental'
  | 'transport'
  | 'adventure'
  | 'camping'
  | 'restaurant';

export type PaymentGateway = 'easypaisa' | 'jazzcash' | 'bank_card' | 'pay_at_property';

export type BookingStatus =
  | 'pending_request'
  | 'awaiting_payment'
  | 'confirmed'
  | 'cancelled'
  | 'refunded';

export type PaymentStatus = 'unpaid' | 'pending_gateway' | 'paid' | 'refunded';

export interface DestinationArea {
  name: string;
  type: string;
  description: string;
}

export interface PakistanDestination {
  id: string;
  name: string;
  region: Exclude<PakistanRegion, 'All'>;
  tagline: string;
  description: string;
  heroImage: string;
  regionBgImage: string;
  elevation: string;
  bestMonths: string;
  avgDailyPkr: number;
  rating: number;
  highlights: string[];
  areas: DestinationArea[];
  lat: number;
  lng: number;
}

export interface BookingProviderOption {
  id: string;
  category: BookingCategory;
  destinationId: string;
  destinationName: string;
  title: string;
  providerName: string;
  pricePkr: number;
  priceUnit: 'per night' | 'per person' | 'per day' | 'per trip' | 'per table';
  rating: number;
  image: string;
  highlights: string[];
  cancellationPolicy: string;
  refundPolicy: string;
  /** Clearly labels whether live instant API is connected or reservation request is sent */
  availabilityMode: 'reservation_request' | 'live_provider';
  maxGuests: number;
}

export interface ReservationRecord {
  id: string;
  bookingRef: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  category: BookingCategory;
  providerId: string;
  providerTitle: string;
  providerName: string;
  destinationName: string;
  checkInDate: string;
  checkOutDate: string;
  guests: number;
  nightsOrUnits: number;
  subtotalPkr: number;
  serviceFeePkr: number;
  taxPkr: number;
  totalPkr: number;
  specialRequests?: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentGateway?: PaymentGateway;
  transactionRef?: string;
  cancellationPolicy: string;
  refundPolicy: string;
  createdAt: string;
}

export interface TravelArticle {
  id: string;
  title: string;
  region: string;
  excerpt: string;
  image: string;
  author: string;
  publishedAt: string;
  status: 'published' | 'draft';
}

export interface CustomerReview {
  id: string;
  authorName: string;
  destinationName: string;
  rating: number;
  comment: string;
  status: 'approved' | 'pending';
  createdAt: string;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  city: string;
  avatarInitials: string;
}
