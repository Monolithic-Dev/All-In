import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "AllIn — AI-Powered Privacy-Preserving Group Dining & Outing Planner",
  description:
    "Coordinate group dining and outings with encrypted private constraints, AI-assisted planning, Swiggy MCP evidence, and unanimous consent.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen overflow-x-clip font-sans antialiased selection:bg-amber-500/30 selection:text-amber-100">
        <div className="pointer-events-none fixed inset-0 -z-10 h-full w-full max-w-full overflow-hidden bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(245,158,11,0.14),transparent)]" aria-hidden="true" />
        <Navbar />
        {children}
      </body>
    </html>
  );
}
