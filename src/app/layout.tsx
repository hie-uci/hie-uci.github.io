import type { Metadata } from "next";
import { Geist_Mono, Montserrat } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import { DEFAULT_SOCIAL_IMAGE, LOGO, serializeJsonLd, SITE_NAME, SITE_URL } from "@/lib/metadata";

// Montserrat is UC Irvine's primary typeface (brand.uci.edu); headings use it and text stays in
// the system UI face. Geist Mono is for the RF Toolbox's numeric readouts.
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const HOME_TITLE = "HIE Lab at UC Irvine | mm-Wave, Terahertz and RF Integrated Circuits";
const HOME_DESCRIPTION =
  "The High-speed Integrated Electronics Laboratory of Prof. Hamidreza Aghasi at UC Irvine designs and measures radar, terahertz and RF chips in CMOS and SiGe, and builds machine learning for analog circuit design.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: HOME_DESCRIPTION,
  keywords: [
    "HIE Lab",
    "UC Irvine",
    "mm-wave",
    "terahertz",
    "integrated circuits",
    "RFIC",
    "analog design",
    "EECS",
  ],
  alternates: { canonical: "/" },
  authors: [{ name: "High-speed Integrated Electronics Laboratory" }],
  creator: "High-speed Integrated Electronics Laboratory at UC Irvine",
  publisher: "University of California, Irvine",
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [{ url: DEFAULT_SOCIAL_IMAGE, width: 1200, height: 630, alt: "A 49–63 GHz radar chip, its bond wires and antennas" }],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [DEFAULT_SOCIAL_IMAGE],
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "ResearchOrganization",
  "@id": `${SITE_URL}/#organization`,
  name: "High-speed Integrated Electronics Laboratory",
  alternateName: ["HIE Lab", "UCI HIE Lab"],
  url: SITE_URL,
  logo: `${SITE_URL}${LOGO}`,
  email: "haghasi@uci.edu",
  telephone: "+1-949-824-8810",
  description:
    "UC Irvine research laboratory advancing mm-wave and terahertz integrated circuits, radar systems, AI-driven analog design, and emerging electronic devices.",
  founder: { "@type": "Person", "@id": `${SITE_URL}/team/#hamidreza-aghasi`, name: "Hamidreza Aghasi" },
  knowsAbout: [
    "Millimeter-wave integrated circuits",
    "Terahertz electronics",
    "FMCW and PMCW radar transceivers",
    "Voltage-controlled oscillators",
    "Power amplifiers",
    "Machine learning for analog and RF circuit design",
  ],
  sameAs: ["https://github.com/hie-uci"],
  parentOrganization: {
    "@type": "CollegeOrUniversity",
    name: "Samueli School of Engineering",
    url: "https://engineering.uci.edu",
    parentOrganization: { "@type": "CollegeOrUniversity", name: "University of California, Irvine", url: "https://uci.edu" },
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Irvine",
    addressRegion: "CA",
    postalCode: "92697",
    addressCountry: "US",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${montserrat.variable} ${geistMono.variable} antialiased transition-colors duration-500`}
      >
        <Providers>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd) }}
          />
          <Navbar />
          {children}
          <Footer />
          <ScrollToTop />
        </Providers>
      </body>
    </html>
  );
}
