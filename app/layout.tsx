import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saffron | Your recipe pantry",
  description: "Save recipes and gather your grocery list in one calm kitchen space.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
