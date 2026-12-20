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
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-amber-300 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-zinc-950">
          Skip to content
        </a>
        <Navbar />
        <div id="main-content">{children}</div>
      </body>
    </html>
  );
}
