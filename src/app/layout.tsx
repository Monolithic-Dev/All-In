import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AllIn — Privacy-Preserving Group Dining & Event Planner",
  description:
    "Deterministic, evidence-backed group dining and outing coordination with zero private disclosure.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-950 text-stone-100 antialiased selection:bg-amber-500/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
