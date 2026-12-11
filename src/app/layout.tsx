import type { Metadata } from 'next';
import './globals.css';
import { TripGenieProvider } from '@/context/TripGenieContext';
import { LoadingScreen } from '@/components/LoadingScreen';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'TripGenie Pakistan — AI Travel Planner & Online Booking Platform',
  description:
    'Explore Hunza, Skardu, Swat, Fairy Meadows, Lahore & Gwadar. Plan AI itineraries and reserve hotels, resorts, 4x4s, guides, and tours across Pakistan.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <TripGenieProvider>
          <LoadingScreen />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </TripGenieProvider>
      </body>
    </html>
  );
}
