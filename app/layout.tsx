import type {Metadata} from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'SupaPulse - Supabase Keep-Alive & Inactivity Prevention',
  description: 'Automated daily ping scheduler and health prober to prevent free-tier Supabase projects from pausing after 7 days of inactivity.',
  openGraph: {
    title: 'SupaPulse - Supabase Keep-Alive & Inactivity Prevention',
    description: 'Keep your Supabase databases active and prevent automatic pausing with automated daily pings.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SupaPulse - Supabase Keep-Alive & Inactivity Prevention',
    description: 'Keep your Supabase databases active and prevent automatic pausing with automated daily pings.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased font-sans selection:bg-emerald-500/30 selection:text-emerald-200" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
