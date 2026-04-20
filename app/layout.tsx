import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Polymarket Finished-Bet Analyzer",
  description:
    "Mirror a Polymarket wallet's completed bets with your bankroll and see how it would have performed.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var t=s||(d?'dark':'light');document.documentElement.classList.toggle('dark',t==='dark');}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen bg-background font-sans antialiased relative">
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10 [background:radial-gradient(80%_60%_at_50%_-10%,hsl(214_95%_60%/0.12),transparent_60%)] dark:[background:radial-gradient(80%_60%_at_50%_-10%,hsl(214_95%_60%/0.10),transparent_60%)]"
        />
        {children}
        <Toaster richColors closeButton position="top-right" />
      </body>
    </html>
  );
}
