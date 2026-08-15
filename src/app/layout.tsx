import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "ROUTE/USDC — Autonomous Settlement Network",
  description:
    "Automatically route US to Mexico supplier invoices across ACH, USDC, MXN, and simulated licensed providers.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#070711",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${GeistSans.variable} ${GeistMono.variable} dark h-full`}
    >
      <body className="min-h-full flex flex-col">
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
