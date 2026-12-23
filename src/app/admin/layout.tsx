import type { Metadata } from "next";
import { brandFontVariables } from "@/lib/fonts";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "Studio CMS | Mustafa Kamshka Studio",
  description: "Protected administrative dashboard for Mustafa Kamshka Studio.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" className={brandFontVariables}>
      <body className="min-h-screen bg-brand-charcoal font-sans text-brand-white antialiased selection:bg-brand-orange selection:text-brand-white">
        {children}
      </body>
    </html>
  );
}
