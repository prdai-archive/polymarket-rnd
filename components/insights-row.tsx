import { Crown, Flame, Skull, TrendingDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPct, formatUSDC } from "@/lib/utils";
import type { Insights } from "@/lib/polymarket/insights";

export function InsightsRow({
  insights,
  capital,
}: {
  insights: Insights;
  capital: number;
}) {
  const decided = insights.wins + insights.losses;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Hit rate
          </CardTitle>
          <Flame className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold tracking-tight">
            {decided > 0 ? `${insights.hitRatePct.toFixed(1)}%` : "—"}
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Badge variant="success" className="text-[10px]">
              {insights.wins}W
            </Badge>
            <Badge variant="destructive" className="text-[10px]">
              {insights.losses}L
            </Badge>
            {insights.ties > 0 ? (
              <Badge variant="outline" className="text-[10px]">
                {insights.ties}T
              </Badge>
            ) : null}
            <span className="text-[11px] text-muted-foreground">
              streak {insights.longestWinStreak}W / {insights.longestLossStreak}L
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Best market
          </CardTitle>
          <Crown className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {insights.bestMarket ? (
            <>
              <div className="text-sm font-medium leading-tight line-clamp-2">
                {insights.bestMarket.title || insights.bestMarket.conditionId}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs text-emerald-600">
                <span className="font-mono tabular-nums">
                  +{formatUSDC(insights.bestMarket.copiedPnl)}
                </span>
                <span>·</span>
                <span>{formatPct(insights.bestMarket.roiPct)}</span>
              </div>
            </>
          ) : (
            <div className="text-sm text-muted-foreground">—</div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Worst market
          </CardTitle>
          <Skull className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {insights.worstMarket ? (
            <>
              <div className="text-sm font-medium leading-tight line-clamp-2">
                {insights.worstMarket.title || insights.worstMarket.conditionId}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs text-red-600">
                <span className="font-mono tabular-nums">
                  {formatUSDC(insights.worstMarket.copiedPnl)}
                </span>
                <span>·</span>
                <span>{formatPct(insights.worstMarket.roiPct)}</span>
              </div>
            </>
          ) : (
            <div className="text-sm text-muted-foreground">—</div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Max drawdown
          </CardTitle>
          <TrendingDown className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold tracking-tight text-red-600">
            -{insights.maxDrawdownPct.toFixed(2)}%
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">
            largest peak-to-trough on {formatUSDC(capital)} bankroll
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
