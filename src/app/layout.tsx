import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { AmbientMotion } from "@/components/AmbientMotion";

export const metadata: Metadata = {
  title: "AllIn — Make a plan everyone can say yes to",
  description:
    "A private, evidence-backed way to plan group dining and outings together.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen overflow-x-clip antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => { try { const saved = localStorage.getItem("allin_theme"); const dark = saved === "dark"; document.documentElement.classList.toggle("dark", dark); document.documentElement.style.colorScheme = dark ? "dark" : "light"; } catch {} })();`,
          }}
        />
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[var(--apricot)] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[var(--ink)]">
          Skip to content
        </a>
        <AmbientMotion />
        <Navbar />
        <div id="main-content">{children}</div>
      </body>
    </html>
  );
}
