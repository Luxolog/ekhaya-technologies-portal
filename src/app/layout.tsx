import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ekhaya Technologies | Owner Portal",
  description: "Central owner dashboard for Ekhaya Technologies platforms.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
