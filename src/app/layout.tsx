import type { Metadata, Viewport } from "next";
import { Montserrat, Open_Sans } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Intro, IntroHeadScript } from "@/components/Intro";
import { MotionInit } from "@/components/MotionInit";
import { SITE_NAME, SITE_URL, TAGLINE } from "@/lib/site";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | ${TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: `${SITE_NAME}, Makurdi, Benue State. ${TAGLINE}`,
  applicationName: SITE_NAME,
  // Favicon: src/app/icon.svg. Share image: src/app/opengraph-image.png
  // (and twitter-image.png), both made from public/apf-logo-band.svg.
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_GB",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#2B9CD8",
  width: "device-width",
  initialScale: 1,
  // Lets the loading screen reach under Safari's floating bottom toolbar.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      className={`${montserrat.variable} ${openSans.variable} antialiased`}
      // The intro script adds classes to <html> before React loads.
      suppressHydrationWarning
    >
      <head>
        <IntroHeadScript />
      </head>
      <body className="relative flex min-h-screen flex-col">
        <Intro />
        <div
          id="top-sentinel"
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-10 w-px"
        />
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <MotionInit />
      </body>
    </html>
  );
}
