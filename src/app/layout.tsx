import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Handly — trusted local pros, booked in minutes",
    template: "%s · Handly",
  },
  description:
    "Book verified cleaners, plumbers, electricians and handymen in Leeds, Manchester and Birmingham. Real prices, held payments, honest reviews.",
  applicationName: "Handly",
  manifest: "/manifest.webmanifest",
};

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#0b6e4f",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
