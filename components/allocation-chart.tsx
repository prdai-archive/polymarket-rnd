"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { Cell, Pie, PieChart } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { formatUSDC } from "@/lib/utils";
import type { MarketResult } from "@/lib/polymarket/types";

const PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "#0ea5e9",
  "#a855f7",
  "#f97316",
  "#10b981",
  "#ec4899",
  "#facc15",
  "#06b6d4",
];

const config = { allocation: { label: "Allocation" } } satisfies ChartConfig;

export function AllocationChart({
  results,
  capital,
  totalIn,
}: {
  results: MarketResult[];
  capital: number;
  totalIn: number;
}) {
  const TOP_N = 8;
  const scale = totalIn > 0 ? capital / totalIn : 0;

  const sorted = React.useMemo(
    () => [...results].sort((a, b) => b.copiedIn - a.copiedIn),
    [results],
  );

  const data = React.useMemo(() => {
    if (sorted.length <= TOP_N) {
      return sorted.map((r) => ({
        name: r.title || r.conditionId,
        value: r.copiedIn,
        sourceIn: r.totalIn,
        weight: totalIn > 0 ? (r.totalIn / totalIn) * 100 : 0,
        copiedPnl: r.copiedPnl,
      }));
    }
    const top = sorted.slice(0, TOP_N);
    const rest = sorted.slice(TOP_N);
    const restCopiedIn = rest.reduce((s, r) => s + r.copiedIn, 0);
    const restTotalIn = rest.reduce((s, r) => s + r.totalIn, 0);
    const restCopiedPnl = rest.reduce((s, r) => s + r.copiedPnl, 0);
    return [
      ...top.map((r) => ({
        name: r.title || r.conditionId,
        value: r.copiedIn,
        sourceIn: r.totalIn,
        weight: totalIn > 0 ? (r.totalIn / totalIn) * 100 : 0,
        copiedPnl: r.copiedPnl,
      })),
      {
        name: `Other (${rest.length} markets)`,
        value: restCopiedIn,
        sourceIn: restTotalIn,
        weight: totalIn > 0 ? (restTotalIn / totalIn) * 100 : 0,
        copiedPnl: restCopiedPnl,
      },
    ];
  }, [sorted, totalIn]);

  if (capital <= 0 || data.length === 0) return null;

  return (
    <div className="grid gap-6">
      {/* Proportional explainer */}
      <div className="rounded-lg border bg-gradient-to-br from-sky-500/[0.04] via-indigo-500/[0.04] to-fuchsia-500/[0.04] p-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Source wallet spent
            </div>
            <div className="font-mono text-base font-semibold tabular-nums">
              {formatUSDC(totalIn)} USDC
            </div>
          </div>
          <ArrowRight className="size-4 text-muted-foreground hidden sm:block" />
          <div>
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Your bankroll
            </div>
            <div className="font-mono text-base font-semibold tabular-nums">
              {formatUSDC(capital)} USDC
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Scale factor
            </div>
            <div className="font-mono text-base font-semibold tabular-nums">
              {scale.toFixed(4)}×
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
          Every market gets the <strong className="text-foreground">same %</strong> of
          your bankroll as it got of the source wallet&apos;s. They put{" "}
          <span className="font-mono">{data[0].weight.toFixed(2)}%</span> of theirs into
          &ldquo;{data[0].name}&rdquo; → so we put{" "}
          <span className="font-mono">{data[0].weight.toFixed(2)}%</span> of yours
          (={" "}
          <span className="font-mono">{formatUSDC(data[0].value)}</span> USDC) into the
          same market.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <ChartContainer config={config} className="h-[360px] w-full">
          <PieChart>
            <ChartTooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as (typeof data)[number];
                return (
                  <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-xl max-w-[280px]">
                    <div className="font-medium leading-tight line-clamp-2 mb-1">
                      {d.name}
                    </div>
                    <div className="grid gap-0.5 text-muted-foreground">
                      <div>
                        Allocation:{" "}
                        <span className="text-foreground font-mono">
                          {d.weight.toFixed(2)}%
                        </span>
                      </div>
                      <div>
                        Source put:{" "}
                        <span className="text-foreground font-mono">
                          {formatUSDC(d.sourceIn)} USDC
                        </span>
                      </div>
                      <div>
                        You put:{" "}
                        <span className="text-foreground font-mono">
                          {formatUSDC(d.value)} USDC
                        </span>
                      </div>
                      <div>
                        Your PnL:{" "}
                        <span
                          className={`font-mono ${
                            d.copiedPnl >= 0 ? "text-emerald-600" : "text-red-600"
                          }`}
                        >
                          {d.copiedPnl >= 0 ? "+" : ""}
                          {formatUSDC(d.copiedPnl)} USDC
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={70}
              outerRadius={120}
              strokeWidth={2}
              paddingAngle={1}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>

        <div className="grid content-start gap-1 self-center">
          <div className="grid grid-cols-[16px_1fr_64px_88px_88px] gap-x-3 px-1 pb-2 text-[10px] uppercase tracking-wide text-muted-foreground border-b">
            <span />
            <span>Market</span>
            <span className="text-right">Alloc %</span>
            <span className="text-right">Source $</span>
            <span className="text-right">You $</span>
          </div>
          {data.map((d, i) => (
            <div
              key={d.name}
              className="grid grid-cols-[16px_1fr_64px_88px_88px] gap-x-3 items-center px-1 py-1.5 text-sm rounded hover:bg-accent/50 transition-colors"
            >
              <span
                className="size-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
              />
              <span
                className="truncate text-foreground/90 leading-tight"
                title={d.name}
              >
                {d.name}
              </span>
              <span className="font-mono tabular-nums text-xs text-foreground text-right">
                {d.weight.toFixed(2)}%
              </span>
              <span className="font-mono tabular-nums text-xs text-muted-foreground text-right">
                {formatUSDC(d.sourceIn)}
              </span>
              <span className="font-mono tabular-nums text-xs text-foreground text-right">
                {formatUSDC(d.value)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
