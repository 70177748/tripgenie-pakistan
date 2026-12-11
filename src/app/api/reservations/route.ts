import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { BOOKING_PROVIDERS } from '@/data/pakistanData';

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get('email');
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return NextResponse.json({
      supabaseConfigured: false,
      reservations: [],
    });
  }

  let query = supabase
    .from('reservations')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (email) {
    query = query.eq('customer_email', email);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { supabaseConfigured: true, reservations: [], error: error.message },
      { status: 500 }
    );
  }

  const mapped = (data || []).map((row) => ({
    id: row.id,
    bookingRef: row.booking_ref,
    userId: row.user_id || 'guest',
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    category: row.category,
    providerId: row.provider_id,
    providerTitle: row.provider_title,
    providerName: row.provider_name,
    destinationName: row.destination_name,
    checkInDate: row.check_in_date,
    checkOutDate: row.check_out_date || row.check_in_date,
    guests: row.guests,
    nightsOrUnits: row.nights_or_units,
    subtotalPkr: row.subtotal_pkr,
    serviceFeePkr: row.service_fee_pkr,
    taxPkr: row.tax_pkr,
    totalPkr: row.total_pkr,
    specialRequests: row.special_requests || '',
    status: row.status,
    paymentStatus: row.payment_status,
    paymentGateway: row.payment_gateway || undefined,
    transactionRef: row.transaction_ref || undefined,
    cancellationPolicy: row.cancellation_policy || '',
    refundPolicy: row.refund_policy || '',
    createdAt: row.created_at,
  }));

  return NextResponse.json({
    supabaseConfigured: true,
    reservations: mapped,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      userId,
      customerName,
      customerEmail,
      customerPhone,
      providerId,
      checkInDate,
      checkOutDate,
      guests = 2,
      nightsOrUnits = 1,
      specialRequests = '',
    } = body;

    if (!customerName || !customerEmail || !customerPhone || !providerId || !checkInDate) {
      return NextResponse.json(
        { error: 'Missing required booking fields.' },
        { status: 400 }
      );
    }

    const provider = BOOKING_PROVIDERS.find((p) => p.id === providerId);
    if (!provider) {
      return NextResponse.json({ error: 'Selected provider not found.' }, { status: 404 });
    }

    const units = Math.max(1, Number(nightsOrUnits) || 1);
    const guestCount = Math.max(1, Number(guests) || 1);
    const multiplier =
      provider.priceUnit === 'per person' ? guestCount * units : units;

    const subtotalPkr = provider.pricePkr * multiplier;
    const serviceFeePkr = Math.round(subtotalPkr * 0.04);
    const taxPkr = Math.round(subtotalPkr * 0.05);
    const totalPkr = subtotalPkr + serviceFeePkr + taxPkr;

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const bookingRef = `TGP-2026-${randomCode}`;

    const record = {
      id: `res-${Date.now()}`,
      bookingRef,
      userId: userId || 'guest',
      customerName,
      customerEmail,
      customerPhone,
      category: provider.category,
      providerId: provider.id,
      providerTitle: provider.title,
      providerName: provider.providerName,
      destinationName: provider.destinationName,
      checkInDate,
      checkOutDate: checkOutDate || checkInDate,
      guests: guestCount,
      nightsOrUnits: units,
      subtotalPkr,
      serviceFeePkr,
      taxPkr,
      totalPkr,
      specialRequests,
      status:
        provider.availabilityMode === 'live_provider'
          ? 'awaiting_payment'
          : 'pending_request',
      paymentStatus: 'unpaid',
      cancellationPolicy: provider.cancellationPolicy,
      refundPolicy: provider.refundPolicy,
      createdAt: new Date().toISOString(),
    };

    const supabase = createSupabaseAdminClient();
    let persistedToSupabase = false;
    let supabaseError: string | null = null;

    if (supabase) {
      const { error } = await supabase.from('reservations').insert({
        booking_ref: record.bookingRef,
        user_id: userId && userId.length === 36 ? userId : null,
        customer_name: record.customerName,
        customer_email: record.customerEmail,
        customer_phone: record.customerPhone,
        category: record.category,
        provider_id: record.providerId,
        provider_title: record.providerTitle,
        provider_name: record.providerName,
        destination_name: record.destinationName,
        check_in_date: record.checkInDate,
        check_out_date: record.checkOutDate,
        guests: record.guests,
        nights_or_units: record.nightsOrUnits,
        subtotal_pkr: record.subtotalPkr,
        service_fee_pkr: record.serviceFeePkr,
        tax_pkr: record.taxPkr,
        total_pkr: record.totalPkr,
        special_requests: record.specialRequests,
        status: record.status,
        payment_status: record.paymentStatus,
        cancellation_policy: record.cancellationPolicy,
        refund_policy: record.refundPolicy,
      });

      if (!error) {
        persistedToSupabase = true;
      } else {
        supabaseError = error.message;
      }
    }

    return NextResponse.json({
      reservation: record,
      supabaseConfigured: Boolean(supabase),
      persistedToSupabase,
      supabaseError,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to process reservation request.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { bookingRef, status } = await req.json();
    if (!bookingRef || !status) {
      return NextResponse.json(
        { error: 'bookingRef and status are required.' },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    let updatedInSupabase = false;

    if (supabase) {
      const { error } = await supabase
        .from('reservations')
        .update({ status })
        .eq('booking_ref', bookingRef);
      if (!error) {
        updatedInSupabase = true;
      }
    }

    return NextResponse.json({
      bookingRef,
      status,
      supabaseConfigured: Boolean(supabase),
      updatedInSupabase,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to update reservation.' }, { status: 500 });
  }
}
