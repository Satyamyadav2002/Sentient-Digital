import type { Metadata } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sentient Digital — Finance & Accounting Solutions Demo",
  description:
    "Interactive demo of Sentient Digital's Finance & Accounting suite: AP/AR automation, 3-way matching, bank reconciliation, expense policies, GST compliance, and live MIS dashboards.",
  openGraph: {
    title: "Sentient Digital — Close the books. Without the chase.",
    description:
      "Experience month-end finance automation in under 60 seconds with zero setup.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${instrumentSerif.variable}`}>
      <body className="font-sans antialiased bg-canvas text-ink">
        {children}
      </body>
    </html>
  );
}
