import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import { DemoProvider } from "@/context/DemoContext";
import Navbar from "@/components/Navbar";
import CookieConsent from "@/components/CookieConsent";
import "./globals.css";

export const metadata: Metadata = {
  title: "FoodHelp | Connecting Restaurants with Communities",
  description:
    "Surplus food donation platform connecting restaurants and NGOs in real time.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <DemoProvider>
          <Toaster position="top-center" />
          <Navbar />
          {children}
          <CookieConsent />
        </DemoProvider>
      </body>
    </html>
  );
}
