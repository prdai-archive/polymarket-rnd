"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatUSDC } from "@/lib/utils";
import type { TimelinePoint } from "@/lib/polymarket/types";

const config = {
  portfolioValue: { label: "Portfolio value", color: "var(--chart-2)" },
} satisfies ChartConfig;

export function TimelineChart({
  timeline,
  baseline,
}: {
  timeline: TimelinePoint[];
  baseline: number;
}) {
  const data = timeline.map((p) => ({
    date: p.closeTime,
    label: new Date(p.closeTime).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    portfolioValue: Number(p.portfolioValue.toFixed(2)),
    title: p.title,
  }));

  const minVal = Math.min(baseline, ...data.map((d) => d.portfolioValue));
  const maxVal = Math.max(baseline, ...data.map((d) => d.portfolioValue));

  // Recharts trick for green-above / red-below baseline split
  const offset =
    maxVal === minVal ? 0.5 : Math.max(0, Math.min(1, (maxVal - baseline) / (maxVal - minVal)));

  return (
    <ChartContainer config={config} className="h-[420px] w-full">
      <AreaChart data={data} margin={{ left: 8, right: 16, top: 16, bottom: 8 }}>
        <defs>
          <linearGradient id="splitFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity={0.45} />
            <stop offset={`${offset * 100}%`} stopColor="#10b981" stopOpacity={0.05} />
            <stop offset={`${offset * 100}%`} stopColor="#ef4444" stopOpacity={0.05} />
            <stop offset="100%" stopColor="#ef4444" stopOpacity={0.4} />
          </linearGradient>
          <linearGradient id="splitStroke" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset={`${offset * 100}%`} stopColor="#10b981" />
            <stop offset={`${offset * 100}%`} stopColor="#ef4444" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={32}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={72}
          domain={["dataMin", "dataMax"]}
          tickFormatter={(v) => formatUSDC(Number(v))}
        />
        <ReferenceLine
          y={baseline}
          stroke="var(--muted-foreground)"
          strokeDasharray="4 4"
          label={{
            value: `Bankroll ${formatUSDC(baseline)}`,
            position: "insideTopRight",
            fill: "var(--muted-foreground)",
            fontSize: 11,
          }}
        />
        <ChartTooltip
          cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload as (typeof data)[number];
            const value = Number(payload[0].value);
            const delta = value - baseline;
            const positive = delta >= 0;
            return (
              <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-xl max-w-[260px]">
                <div className="text-muted-foreground text-[10px] mb-1">
                  {p.label}
                </div>
                <div className="font-medium leading-tight line-clamp-2 mb-1">
                  {p.title}
                </div>
                <div className="font-mono text-sm tabular-nums">
                  {formatUSDC(value)} USDC
                </div>
                <div
                  className={`text-[11px] font-mono tabular-nums ${
                    positive ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {positive ? "+" : ""}
                  {formatUSDC(delta)} vs bankroll
                </div>
              </div>
            );
          }}
        />
        <Area
          type="monotone"
          dataKey="portfolioValue"
          stroke="url(#splitStroke)"
          strokeWidth={2.5}
          fill="url(#splitFill)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
      </AreaChart>
    </ChartContainer>
  );
}
