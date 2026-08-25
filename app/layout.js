import './globals.css';

export const metadata = {
  title: 'Ritual — Monthly Routine Tracker',
  description: 'A quiet place to track the things you do every day.',
  icons: {
    icon: '/logo-emblem.png',
  },
  robots: { index: false, follow: false },
};

export const viewport = {
  themeColor: '#e9e1cd',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* #16: dns-prefetch + preconnect for both Google Fonts hosts
            prevents a ~100-300ms DNS lookup delay on first font request */}
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="dns-prefetch" href="https://fonts.gstatic.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* #26: &display=swap prevents FOIT — text renders in fallback font
            immediately while Fraunces/Inter load in the background */}
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
