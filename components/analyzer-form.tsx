"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarIcon, Loader2, PlayCircle } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { AnalysisReport } from "@/lib/polymarket/types";

const DEFAULT_ADDRESS = "0x04283f2fef49d70d8c55ab240450d17a65bf85b1";
const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/u;

type Preset = { label: string; days?: number; allTime?: boolean; ytd?: boolean };

const PRESETS: Preset[] = [
  { label: "7d", days: 7 },
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
  { label: "1y", days: 365 },
  { label: "YTD", ytd: true },
  { label: "All-time", allTime: true },
];

export interface AnalyzerFormHandle {
  applyPresetAndSubmit: (preset: "year" | "all-time") => void;
}

interface AnalyzerFormProps {
  loading: boolean;
  onLoadingChange: (loading: boolean) => void;
  onResult: (report: AnalysisReport) => void;
  onError: (message: string) => void;
}

function rangeForPreset(p: Preset): DateRange {
  const end = new Date();
  if (p.allTime) {
    return { from: new Date("2020-01-01T00:00:00Z"), to: end };
  }
  if (p.ytd) {
    const start = new Date(end.getFullYear(), 0, 1);
    return { from: start, to: end };
  }
  const start = new Date(end);
  start.setDate(start.getDate() - (p.days ?? 30));
  return { from: start, to: end };
}

export const AnalyzerForm = React.forwardRef<AnalyzerFormHandle, AnalyzerFormProps>(
  function AnalyzerForm({ loading, onLoadingChange, onResult, onError }, ref) {
    const [address, setAddress] = React.useState(DEFAULT_ADDRESS);
    const [capital, setCapital] = React.useState<string>("1000");
    const [range, setRange] = React.useState<DateRange | undefined>(() =>
      rangeForPreset({ label: "30d", days: 30 }),
    );
    const [activePreset, setActivePreset] = React.useState<string | null>("30d");

    React.useImperativeHandle(ref, () => ({
      applyPresetAndSubmit(target) {
        const preset =
          target === "year"
            ? PRESETS.find((p) => p.label === "1y")!
            : PRESETS.find((p) => p.label === "All-time")!;
        const r = rangeForPreset(preset);
        setRange(r);
        setActivePreset(preset.label);
        // wait a tick so state flushes, then submit
        setTimeout(() => {
          submit(address, Number(capital), r).catch(() => undefined);
        }, 0);
      },
    }));

    function applyPreset(p: Preset) {
      const r = rangeForPreset(p);
      setRange(r);
      setActivePreset(p.label);
    }

    function validate(addr: string, cap: number, r?: DateRange): string | null {
      if (!ADDRESS_RE.test(addr.trim()))
        return "Address must be 0x followed by 40 hex characters.";
      if (!Number.isFinite(cap) || cap <= 0)
        return "Initial investment must be a positive number.";
      if (!r?.from || !r?.to) return "Pick a start and end date.";
      if (!(r.from.getTime() < r.to.getTime()))
        return "Start date must be before end date.";
      return null;
    }

    async function submit(addr: string, cap: number, r?: DateRange) {
      const err = validate(addr, cap, r);
      if (err) {
        toast.error(err);
        return;
      }

      const startISO = startOfDayUTC(r!.from!).toISOString();
      const endISO = endOfDayExclusiveUTC(r!.to!).toISOString();

      onLoadingChange(true);
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            address: addr.trim(),
            capital: cap,
            start: startISO,
            end: endISO,
          }),
        });

        const body = (await res.json()) as AnalysisReport | { error: string };
        if (!res.ok || "error" in body) {
          const message =
            "error" in body ? body.error : `Request failed with status ${res.status}`;
          onError(message);
          toast.error(message);
          return;
        }

        onResult(body);
        toast.success(
          `Analyzed ${body.summary.marketCount} completed market${
            body.summary.marketCount === 1 ? "" : "s"
          }.`,
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : "Network error";
        onError(message);
        toast.error(message);
      } finally {
        onLoadingChange(false);
      }
    }

    async function onSubmit(e: React.FormEvent) {
      e.preventDefault();
      await submit(address, Number(capital), range);
    }

    return (
      <Card className="overflow-hidden border-border/60">
        <CardHeader className="bg-gradient-to-br from-sky-500/[0.04] via-indigo-500/[0.04] to-fuchsia-500/[0.04]">
          <CardTitle className="text-lg">Run Analysis</CardTitle>
          <CardDescription>
            Pick a wallet, your initial investment, and a window. We split your
            bankroll across the wallet&apos;s completed bets in proportion to what they
            put in each market.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={onSubmit} className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="address">Wallet address</Label>
              <Input
                id="address"
                spellCheck={false}
                autoComplete="off"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="0x..."
                disabled={loading}
                className="font-mono text-xs"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="capital">Initial investment (USDC)</Label>
                <Input
                  id="capital"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={capital}
                  onChange={(e) => setCapital(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="grid gap-2">
                <Label>Date range</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={loading}
                      className={cn(
                        "justify-start text-left font-normal",
                        !range?.from && "text-muted-foreground",
                      )}
                    >
                      <CalendarIcon className="size-4" />
                      {range?.from ? (
                        range.to ? (
                          <>
                            {format(range.from, "LLL d, yyyy")} —{" "}
                            {format(range.to, "LLL d, yyyy")}
                          </>
                        ) : (
                          format(range.from, "LLL d, yyyy")
                        )
                      ) : (
                        <span>Pick a date range</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="range"
                      defaultMonth={range?.from}
                      selected={range}
                      onSelect={(r) => {
                        setRange(r);
                        setActivePreset(null);
                      }}
                      numberOfMonths={2}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground mr-1">Quick range:</span>
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  disabled={loading}
                  onClick={() => applyPreset(p)}
                  className={cn(
                    "px-2.5 py-1 text-xs rounded-full border transition-colors",
                    activePreset === p.label
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background text-muted-foreground border-border hover:text-foreground hover:bg-accent",
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <Button type="submit" disabled={loading} className="w-fit">
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Analyzing…
                </>
              ) : (
                <>
                  <PlayCircle className="size-4" /> Analyze
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  },
);

function startOfDayUTC(d: Date): Date {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0));
}

function endOfDayExclusiveUTC(d: Date): Date {
  return new Date(
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0),
  );
}
