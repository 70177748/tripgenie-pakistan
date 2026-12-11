import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { to, eventType, subject, details } = await req.json();

    if (!to || !eventType || !subject) {
      return NextResponse.json(
        { error: 'Recipient email, eventType, and subject are required.' },
        { status: 400 }
      );
    }

    const resendKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.EMAIL_FROM_ADDRESS || 'concierge@tripgenie.pk';

    if (!resendKey) {
      return NextResponse.json({
        dispatched: false,
        mode: 'preview_logged',
        message: 'RESEND_API_KEY not configured; notification logged in platform activity.',
        preview: { to, from: fromEmail, eventType, subject, details },
      });
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [to],
        subject,
        html: `<div style="font-family:sans-serif;padding:20px;color:#0f172a">
          <h2 style="color:#059669">TripGenie Pakistan</h2>
          <p><strong>${subject}</strong></p>
          <p>${details || ''}</p>
        </div>`,
      }),
    });

    const data = await res.json();
    return NextResponse.json({
      dispatched: res.ok,
      mode: 'live_resend',
      providerResponse: data,
    });
  } catch {
    return NextResponse.json({ error: 'Email dispatch failed.' }, { status: 500 });
  }
}
