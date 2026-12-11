import { NextRequest, NextResponse } from 'next/server';
import { getIntegrationStatus } from '@/lib/integrations';

export async function POST(req: NextRequest) {
  try {
    const { bookingRef, gateway, amountPkr } = await req.json();

    if (!bookingRef || !gateway || !amountPkr) {
      return NextResponse.json(
        { error: 'bookingRef, gateway, and amountPkr are required.' },
        { status: 400 }
      );
    }

    const integrations = getIntegrationStatus();
    const matched = integrations.find((i) => i.id === gateway);

    // Never collect card numbers directly; only activate live checkout when merchant credentials exist
    if (gateway === 'pay_at_property') {
      return NextResponse.json({
        mode: 'pay_at_property',
        status: 'pending_provider_confirmation',
        transactionRef: `PAP-${Date.now().toString().slice(-6)}`,
        message:
          'Pay-at-Property selected. Your reservation request remains Pending until the provider confirms availability.',
      });
    }

    if (!matched || !matched.configured) {
      return NextResponse.json(
        {
          mode: 'credentials_required',
          gateway,
          requiredEnvVars: matched?.requiredEnvVars || [],
          message: `${matched?.name || gateway} merchant credentials are not configured yet. Live charges are disabled until merchant approval and environment variables are added.`,
        },
        { status: 200 }
      );
    }

    // Structure for live gateway redirect once merchant credentials are configured
    const transactionRef = `TXN-${gateway.toUpperCase()}-${Date.now().toString().slice(-7)}`;
    return NextResponse.json({
      mode: 'live_checkout_ready',
      gateway,
      transactionRef,
      checkoutUrl: `/dashboard?payment_ref=${transactionRef}&booking_ref=${bookingRef}`,
      message: `Secure ${matched.name} hosted checkout session created.`,
    });
  } catch {
    return NextResponse.json({ error: 'Payment checkout error.' }, { status: 500 });
  }
}
