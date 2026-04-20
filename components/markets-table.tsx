"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn, formatDate, formatPct, formatUSDC } from "@/lib/utils";
import type { MarketResult } from "@/lib/polymarket/types";

type SortKey =
  | "closeTime"
  | "title"
  | "totalIn"
  | "realizedPnl"
  | "roiPct"
  | "copiedIn"
  | "copiedPnl"
  | "alloc";

type SortDir = "asc" | "desc";

function valueOf(r: MarketResult, key: SortKey, totalIn: number): number | string {
  switch (key) {
    case "closeTime":
      return r.closeTimestamp;
    case "title":
      return (r.title || r.conditionId).toLowerCase();
    case "totalIn":
      return r.totalIn;
    case "realizedPnl":
      return r.realizedPnl;
    case "roiPct":
      return r.roiPct;
    case "copiedIn":
      return r.copiedIn;
    case "copiedPnl":
      return r.copiedPnl;
    case "alloc":
      return totalIn > 0 ? r.totalIn / totalIn : 0;
  }
}

export function MarketsTable({
  results,
  totalIn,
}: {
  results: MarketResult[];
  totalIn: number;
}) {
  const [sortKey, setSortKey] = React.useState<SortKey>("alloc");
  const [sortDir, setSortDir] = React.useState<SortDir>("desc");

  const sorted = React.useMemo(() => {
    const copy = [...results];
    copy.sort((a, b) => {
      const va = valueOf(a, sortKey, totalIn);
      const vb = valueOf(b, sortKey, totalIn);
      if (typeof va === "string" && typeof vb === "string") {
        return sortDir === "asc" ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      const na = Number(va);
      const nb = Number(vb);
      return sortDir === "asc" ? na - nb : nb - na;
    });
    return copy;
  }, [results, sortKey, sortDir, totalIn]);

  function toggle(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "title" ? "asc" : "desc");
    }
  }

  return (
    <div className="rounded-xl border overflow-hidden">
      <ScrollArea className="h-[520px]">
        <Table>
          <TableHeader className="sticky top-0 bg-background z-10">
            <TableRow>
              <SortableHead
                className="w-[110px]"
                k="closeTime"
                sortKey={sortKey}
                dir={sortDir}
                onClick={toggle}
              >
                Closed
              </SortableHead>
              <SortableHead k="title" sortKey={sortKey} dir={sortDir} onClick={toggle}>
                Market
              </SortableHead>
              <SortableHead
                k="alloc"
                align="right"
                sortKey={sortKey}
                dir={sortDir}
                onClick={toggle}
                className="w-[170px]"
              >
                Alloc %
              </SortableHead>
              <SortableHead
                k="totalIn"
                align="right"
                sortKey={sortKey}
                dir={sortDir}
                onClick={toggle}
              >
                Source In
              </SortableHead>
              <SortableHead
                k="roiPct"
                align="right"
                sortKey={sortKey}
                dir={sortDir}
                onClick={toggle}
              >
                ROI
              </SortableHead>
              <SortableHead
                k="copiedIn"
                align="right"
                sortKey={sortKey}
                dir={sortDir}
                onClick={toggle}
              >
                Copied In
              </SortableHead>
              <SortableHead
                k="copiedPnl"
                align="right"
                sortKey={sortKey}
                dir={sortDir}
                onClick={toggle}
              >
                Copied PnL
              </SortableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((r) => {
              const positive = r.realizedPnl >= 0;
              const weight = totalIn > 0 ? (r.totalIn / totalIn) * 100 : 0;
              return (
                <TableRow
                  key={r.conditionId}
                  className={cn(
                    positive
                      ? "hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20"
                      : "hover:bg-red-50/50 dark:hover:bg-red-950/20",
                  )}
                >
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDate(r.closeTime)}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium leading-tight line-clamp-2 max-w-[320px]">
                      {r.title || r.conditionId}
                    </div>
                    {r.outcomes.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {r.outcomes.map((o) => (
                          <Badge key={o} variant="outline" className="text-[10px]">
                            {o}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className="align-middle">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500"
                          style={{ width: `${Math.min(100, weight)}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-xs text-muted-foreground w-12 text-right">
                        {weight.toFixed(2)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatUSDC(r.totalIn)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right tabular-nums",
                      positive ? "text-emerald-600" : "text-red-600",
                    )}
                  >
                    {formatPct(r.roiPct)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatUSDC(r.copiedIn)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right tabular-nums font-medium",
                      positive ? "text-emerald-600" : "text-red-600",
                    )}
                  >
                    {positive ? "+" : ""}
                    {formatUSDC(r.copiedPnl)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </ScrollArea>
    </div>
  );
}

function SortableHead({
  children,
  k,
  sortKey,
  dir,
  onClick,
  align = "left",
  className,
}: {
  children: React.ReactNode;
  k: SortKey;
  sortKey: SortKey;
  dir: SortDir;
  onClick: (k: SortKey) => void;
  align?: "left" | "right";
  className?: string;
}) {
  const active = sortKey === k;
  return (
    <TableHead className={cn(align === "right" && "text-right", className)}>
      <button
        type="button"
        onClick={() => onClick(k)}
        className={cn(
          "inline-flex items-center gap-1 text-xs font-medium transition-colors",
          align === "right" && "ml-auto",
          active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
        )}
      >
        {children}
        {active ? (
          dir === "asc" ? (
            <ArrowUp className="size-3" />
          ) : (
            <ArrowDown className="size-3" />
          )
        ) : (
          <ArrowUpDown className="size-3 opacity-40" />
        )}
      </button>
    </TableHead>
  );
}
