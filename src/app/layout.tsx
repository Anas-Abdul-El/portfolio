import type { Metadata, Viewport } from "next";
import { Anybody, Atkinson_Hyperlegible_Next, Atkinson_Hyperlegible_Mono } from "next/font/google";
import { site } from "@/content/site";
import "./globals.css";

const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
const text = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-text", display: "swap" });
const code = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"], variable: "--font-code", display: "swap", preload: false,
});

const title = `${site.shortName}, ${site.role.toLowerCase()}`;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title,
  description: site.description,
  alternates: { canonical: "/" },
  authors: [{ name: site.name, url: site.github }],
  openGraph: {
    type: "website", url: "/", title, description: site.description, siteName: site.shortName,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "A figure walking towards a tall slab with a slit of light, in fog" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#a3aeac" };

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  url: site.url,
  email: `mailto:${site.email}`,
  sameAs: [site.github],
  address: { "@type": "PostalAddress", addressLocality: "Tripoli", addressCountry: "LB" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${code.variable}`}>
      <body>
        <noscript>
          <style>{`[data-shot]:not([data-shot="hero"], [data-shot="contact"]) { background-color: #12171a }`}</style>
        </noscript>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      </body>
    </html>
  );
}
