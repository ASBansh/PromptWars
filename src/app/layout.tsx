import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/navigation/navbar";
import { RoomieProvider } from "@/components/providers/roomie-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Roomie — Find your people. Find your place.",
  description:
    "Compatibility-first flatmate discovery and shared accommodation platform built for Indian cities.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#141C24] antialiased">
        <RoomieProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </RoomieProvider>
      </body>
    </html>
  );
}
