import { Activity, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export function Header() {
  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-background/70 border-b">
      <div className="container mx-auto px-4 py-3 max-w-6xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-lg bg-gradient-to-br from-sky-500 via-indigo-500 to-fuchsia-500 text-white grid place-items-center shadow-sm">
            <Activity className="size-4" strokeWidth={2.5} />
          </div>
          <div className="leading-tight">
            <h1 className="text-base font-semibold tracking-tight">
              Polymarket Bet Mirror
            </h1>
            <p className="text-[11px] text-muted-foreground">
              Backtest a wallet&apos;s finished bets with your bankroll.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="hidden sm:inline-flex gap-1.5 text-xs text-muted-foreground"
          >
            <a
              href="https://polymarket.com"
              target="_blank"
              rel="noreferrer noopener"
            >
              Polymarket <ExternalLink className="size-3" />
            </a>
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
