import { NextResponse } from 'next/server';
import { getIntegrationStatus } from '@/lib/integrations';

export async function GET() {
  const integrations = getIntegrationStatus();
  return NextResponse.json({
    service: 'TripGenie Pakistan API',
    status: 'operational',
    timestamp: new Date().toISOString(),
    integrations,
  });
}
