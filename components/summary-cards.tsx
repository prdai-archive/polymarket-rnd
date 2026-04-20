import { ArrowDownRight, ArrowUpRight, Coins, ListChecks, Wallet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, formatPct, formatUSDC } from "@/lib/utils";
import type { AnalysisSummary } from "@/lib/polymarket/types";

export function SummaryCards({ summary }: { summary: AnalysisSummary }) {
  const copiedPositive = summary.copiedTotalPnl >= 0;
  const sourcePositive = summary.sourceTotalPnl >= 0;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        title="Markets analyzed"
        value={summary.marketCount.toLocaleString()}
        icon={<ListChecks className="size-4" />}
        sub={summary.profileLabel}
      />
      <StatCard
        title="Initial investment"
        value={`${formatUSDC(summary.copiedCapital)} USDC`}
        icon={<Wallet className="size-4" />}
        sub="Bankroll you provided"
      />
      <StatCard
        title="Copied final value"
        value={`${formatUSDC(summary.copiedFinalValue)} USDC`}
        icon={<Coins className="size-4" />}
        sub={
          <Badge variant={copiedPositive ? "success" : "destructive"}>
            {copiedPositive ? (
              <ArrowUpRight className="size-3" />
            ) : (
              <ArrowDownRight className="size-3" />
            )}
            {formatPct(summary.copiedRoiPct)}
          </Badge>
        }
        valueClassName={copiedPositive ? "text-emerald-600" : "text-red-600"}
      />
      <StatCard
        title="Source ROI"
        value={formatPct(summary.sourceRoiPct)}
        icon={
          sourcePositive ? (
            <ArrowUpRight className="size-4" />
          ) : (
            <ArrowDownRight className="size-4" />
          )
        }
        sub={`${formatUSDC(summary.sourceTotalIn)} in / ${formatUSDC(
          summary.sourceTotalOut,
        )} out`}
        valueClassName={sourcePositive ? "text-emerald-600" : "text-red-600"}
      />
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  sub,
  valueClassName,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  sub?: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className={cn("text-2xl font-semibold tracking-tight", valueClassName)}>
          {value}
        </div>
        {sub ? (
          <div className="text-xs text-muted-foreground mt-1 truncate">{sub}</div>
        ) : null}
      </CardContent>
    </Card>
  );
}
