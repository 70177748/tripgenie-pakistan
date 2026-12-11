export interface IntegrationItem {
  id: string;
  name: string;
  category: 'Database & Auth' | 'Pakistani Payment Gateway' | 'Card Payments' | 'Email Notifications';
  configured: boolean;
  requiredEnvVars: string[];
  note: string;
}

export function getIntegrationStatus(): IntegrationItem[] {
  const hasSupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const hasEasypaisa = Boolean(
    process.env.EASYPAISA_MERCHANT_ID && process.env.EASYPAISA_HASH_KEY
  );
  const hasJazzCash = Boolean(
    process.env.JAZZCASH_MERCHANT_ID &&
      process.env.JAZZCASH_PASSWORD &&
      process.env.JAZZCASH_INTEGRITY_SALT
  );
  const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY);
  const hasResend = Boolean(process.env.RESEND_API_KEY);

  return [
    {
      id: 'supabase',
      name: 'Supabase PostgreSQL & Auth',
      category: 'Database & Auth',
      configured: hasSupabase,
      requiredEnvVars: ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'],
      note: hasSupabase
        ? 'Connected to live Supabase project.'
        : 'Running with local fallback storage until Supabase env vars are added.',
    },
    {
      id: 'easypaisa',
      name: 'Easypaisa Merchant Checkout',
      category: 'Pakistani Payment Gateway',
      configured: hasEasypaisa,
      requiredEnvVars: ['EASYPAISA_MERCHANT_ID', 'EASYPAISA_STORE_ID', 'EASYPAISA_HASH_KEY'],
      note: hasEasypaisa
        ? 'Merchant credentials detected. Redirect checkout active.'
        : 'Awaiting Easypaisa merchant approval & credentials. Disabled for live charges.',
    },
    {
      id: 'jazzcash',
      name: 'JazzCash Hosted Payment',
      category: 'Pakistani Payment Gateway',
      configured: hasJazzCash,
      requiredEnvVars: ['JAZZCASH_MERCHANT_ID', 'JAZZCASH_PASSWORD', 'JAZZCASH_INTEGRITY_SALT'],
      note: hasJazzCash
        ? 'Merchant credentials detected. Hosted checkout active.'
        : 'Awaiting JazzCash merchant credentials. Disabled for live charges.',
    },
    {
      id: 'bank_card',
      name: 'Bank Cards (Visa / Mastercard via Stripe)',
      category: 'Card Payments',
      configured: hasStripe,
      requiredEnvVars: ['STRIPE_SECRET_KEY', 'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY'],
      note: hasStripe
        ? 'Stripe Checkout enabled. Card details handled exclusively by Stripe.'
        : 'Awaiting Stripe API keys. Card details are never collected directly by TripGenie.',
    },
    {
      id: 'resend',
      name: 'Transactional Email (Resend)',
      category: 'Email Notifications',
      configured: hasResend,
      requiredEnvVars: ['RESEND_API_KEY', 'EMAIL_FROM_ADDRESS'],
      note: hasResend
        ? 'Live email dispatch active for bookings, receipts & reminders.'
        : 'Email payloads are logged & previewed until RESEND_API_KEY is configured.',
    },
  ];
}
