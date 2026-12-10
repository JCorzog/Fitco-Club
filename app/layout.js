import './globals.css';
import DesktopNav from '../components/DesktopNav';
import Footer from '../components/Footer';
import NativeAppBridge from '../components/NativeAppBridge';
import { OrzaLangProvider } from '../lib/i18n';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FAF8F5',
};

export const metadata = {
  metadataBase: new URL('https://www.orzaguide.com'),
  title: 'Orza · The Fitness Guide',
  description:
    'Descubre, compara y reseña los mejores estudios de fitness en CDMX. Arma tu Top 4 y sella tu Pasaporte.',
  icons: {
    icon: '/orza-logo.png',
    apple: '/orza-logo.png',
  },
  openGraph: {
    title: 'Orza · The Fitness Guide',
    description:
      'Estudios · Reseñas · Pasaporte Personal. La guía independiente de fitness en CDMX.',
    url: 'https://www.orzaguide.com',
    siteName: 'Orza',
    images: [
      {
        url: '/orza-logo.png',
        width: 1080,
        height: 1080,
        alt: 'Orza · The Fitness Guide',
      },
    ],
    locale: 'es_MX',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Orza · The Fitness Guide',
    description:
      'Estudios · Reseñas · Pasaporte Personal. La guía independiente de fitness en CDMX.',
    images: ['/orza-logo.png'],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="bg-cream text-navy antialiased min-h-screen flex flex-col"
        style={{ fontFamily: 'var(--font-sans), sans-serif' }}
      >
        <OrzaLangProvider>
          <NativeAppBridge />
          <DesktopNav />
          <div className="flex-1">{children}</div>
          <Footer />
        </OrzaLangProvider>
      </body>
    </html>
  );
}
