import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { getPlatformConfig, getServiceLocations } from "@/server/services-repo";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://nivaas.example";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Nivaas — Expert Home Services at Your Convenience",
    template: "%s | Nivaas",
  },
  description:
    "Book trusted home service professionals for cleaning, repairs, plumbing, electrical work and maintenance across India. Transparent pricing, verified technicians, doorstep service.",
  applicationName: "Nivaas",
  keywords: [
    "home services",
    "home cleaning",
    "AC repair",
    "electrician",
    "plumbing",
    "pest control",
    "doorstep service India",
  ],
  authors: [{ name: "Nivaas" }],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "Nivaas",
    title: "Nivaas — Expert Home Services at Your Convenience",
    description:
      "Book trusted home service professionals for cleaning, repairs, plumbing, electrical work and maintenance across India.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Nivaas home services",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nivaas — Expert Home Services",
    description:
      "Book trusted home service professionals for cleaning, repairs and maintenance across India.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#174C3C",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [config, locations] = await Promise.all([
    getPlatformConfig(),
    getServiceLocations(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: config.brandName,
    description:
      "Home services marketplace connecting households with verified home service professionals.",
    url: SITE_URL,
    telephone: config.supportPhone,
    email: config.supportEmail,
    areaServed: locations.map((l) => ({
      "@type": "City",
      name: l.city,
      address: {
        "@type": "PostalAddress",
        addressLocality: l.city,
        addressRegion: l.state,
        addressCountry: "IN",
      },
    })),
    priceRange: "₹₹",
    aggregateRating: undefined,
  };

  return (
    <html lang="en-IN" className={`${manrope.variable} ${inter.variable}`}>
      <body className="flex min-h-dvh flex-col bg-white antialiased">
        <ToastProvider>
          {children}
        </ToastProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
