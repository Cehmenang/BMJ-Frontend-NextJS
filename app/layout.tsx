import type { Metadata } from "next";
import "./globals.css";
import LayoutNav from "@/components/navbar/LayoutNav";
import QuickAction from "@/components/quick/QuickAction";
import LayoutFooter from "@/components/footer/LayoutFooter";
import { Boldonse } from "next/font/google";

const SITE_URL = "https://www.bandarmusikjakarta.com";
const SITE_NAME = "Bandar Musik Jakarta";
const TITLE = "Bandar Musik Jakarta - Toko Alat Musik & Audio Terlengkap di Jakarta";
const DESCRIPTION =
  "Toko alat musik di Jakarta Pusat: gitar, drum, keyboard & sound system 100% original. Harga bisa nego, beli di toko atau online.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "music store",
  referrer: "origin-when-cross-origin",

  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: SITE_NAME,
    locale: "id_ID",
    type: "website",
    images: [
      {
        url: "/meta/BMJOG.webp",
        width: 1200,
        height: 630,
        alt: "Bandar Musik Jakarta - Toko Alat Musik di Jakarta Pusat",
      },
      { url: "/meta/BMJOGSquare.webp", width: 600, height: 600, alt: SITE_NAME },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/meta/BMJOG.webp"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  icons: {
    icon: [{ url: "/meta/BMJOGSquare.png", type: "image/png" }],
    apple: [{ url: "/meta/BMJFavSafari.png", sizes: "180x180", type: "image/png" }],
    other: [{ rel: "mask-icon", url: "/meta/BMJFavSafari.svg", color: "#1a1a1a" }],
  },
  manifest: "/site.webmanifest",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "MusicStore",
  name: SITE_NAME,
  alternateName: "BMJ",
  url: SITE_URL,
  logo: `${SITE_URL}/meta/BMJOGSquare.webp`,
  image: `${SITE_URL}/meta/BMJOG.webp`,
  description: DESCRIPTION,
  telephone: "+6281929290560",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Jl. Rajawali Selatan I No.26A, RT.3/RW.2",
    addressLocality: "Jakarta Pusat",
    addressRegion: "DKI Jakarta",
    postalCode: "10720",
    addressCountry: "ID",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: -6.1467131,
    longitude: 106.837832,
  },
  // Cocokkan dengan jam buka asli toko
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "10:00",
      closes: "19:30",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Saturday"],
      opens: "10:00",
      closes: "18:00",
    },
  ],
  sameAs: [
    "https://www.tokopedia.com/bandarmusikjakarta",
    "https://www.instagram.com/bandarmusikjakarta_bmj",
    "https://www.youtube.com/@bandarmusikjakarta_bmj",
    "https://www.tiktok.com/@bandarmusikjakarta_bmj",
  ],
  priceRange: "$$",
  paymentAccepted: "Cash, Credit Card, Debit Card, Transfer",
  currenciesAccepted: "IDR",
};

const boldonse = Boldonse({
  subsets: ["latin"],
  variable: "--font-boldonse",
  weight: "400",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="dns-prefetch" href="https://server.bandarmusikjakarta.com" />
        <link rel="preconnect" href="https://server.bandarmusikjakarta.com" crossOrigin="anonymous" />
        <script defer src="https://analytics.bandarmusikjakarta.com/script.js" data-website-id="9b499a3d-a083-4aa8-8dbd-1a894483150c"></script>
      </head>
      <body className={`font-poppins antialiased ${boldonse.variable}`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <LayoutNav />
        <div className="wrap">{children}</div>
        <QuickAction />
        <LayoutFooter />
      </body>
    </html>
  );
}