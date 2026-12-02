import type { Metadata } from "next";
import type { ReactNode } from "react";
import Header from "@/components/header";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ReturnDesk — Returns Management",
    template: "%s | ReturnDesk",
  },
  description:
    "A modern workspace for managing customer return requests.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas antialiased">
        <Header />

        {children}
      </body>
    </html>
  );
}