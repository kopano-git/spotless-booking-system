import "./globals.css";
import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import Navbar from "@/components/Navbar";
import ContactBubble from "@/components/ContactBubble";
import "leaflet/dist/leaflet.css";

// Body font
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
// Heading font
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

const description = "Premium mobile car detailing across Cape Town. Book online, pay on arrival.";

export const metadata: Metadata = {
  metadataBase: new URL("https://spotless-zeta.vercel.app"),
  title: { default: "SPOTLESS | Auto Care", template: "%s | SPOTLESS" },
  description,
  openGraph: {
    title: "SPOTLESS | Auto Care",
    description,
    siteName: "SPOTLESS",
    images: ["/spotless.png"],
    locale: "en_ZA",
    type: "website",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${outfit.variable} font-sans bg-[#F9F9F9] text-gray-900 min-h-screen flex flex-col`}>
        
        <Navbar />

        <main className="flex-grow">
          {children}
        </main>

        <footer className="bg-white border-t mt-auto pt-12 pb-8">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 mb-8">
              
              {/* Brand & Tagline */}
              <div className="max-w-xs">
                <h3 className="font-heading text-xl font-bold text-black mb-2">SPOTLESS.</h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Premium mobile detailing. We bring the transformation to you.
                </p>
              </div>

              {/* Operating Hours */}
              <div>
                <h4 className="font-heading font-semibold text-black mb-3 text-sm uppercase tracking-wider">Operating Hours</h4>
                <ul className="space-y-1.5 text-sm text-gray-500">
                  <li className="flex justify-between gap-8">
                    <span>Monday - Friday</span>
                    <span className="font-medium text-black">9am - 6pm</span>
                  </li>
                  <li className="flex justify-between gap-8">
                    <span>Saturday</span>
                    <span className="font-medium text-black">9am - 1pm</span>
                  </li>
                  <li className="flex justify-between gap-8">
                    <span>Sunday</span>
                    <span className="font-medium text-red-500 uppercase text-xs tracking-wider mt-0.5">Closed</span>
                  </li>
                </ul>
              </div>

              {/* Quick Links */}
              <div>
                <h4 className="font-heading font-semibold text-black mb-3 text-sm uppercase tracking-wider">Quick Links</h4>
                <ul className="space-y-1.5 text-sm text-gray-500">
                  <li><a href="/" className="hover:text-black transition-colors">Services</a></li>
                  <li><a href="/locations" className="hover:text-black transition-colors">Locations</a></li>
                  <li><a href="/my-bookings" className="hover:text-black transition-colors">My Bookings</a></li>
                </ul>
              </div>

            </div>

            {/* Bottom Bar */}
            <div className="border-t border-gray-100 pt-6 text-center text-xs text-gray-400 font-light tracking-wide">
              © {new Date().getFullYear()} SPOTLESS. Payment collected upon arrival.
            </div>
          </div>
        </footer>

        <ContactBubble />

      </body>
    </html>
  );
}