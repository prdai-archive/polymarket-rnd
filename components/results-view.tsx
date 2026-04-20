"use client";

import * as React from "react";
import { LineChart, PieChart as PieIcon, Table as TableIcon } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MarketsTable } from "@/components/markets-table";
import { TimelineChart } from "@/components/timeline-chart";
import { AllocationChart } from "@/components/allocation-chart";
import { SummaryCards } from "@/components/summary-cards";
import { InsightsRow } from "@/components/insights-row";
import { EmptyState } from "@/components/empty-state";
import { computeInsights } from "@/lib/polymarket/insights";
import type { AnalysisReport } from "@/lib/polymarket/types";

export function ResultsView({
  report,
  onTryAllTime,
  onTryYear,
}: {
  report: AnalysisReport;
  onTryAllTime?: () => void;
  onTryYear?: () => void;
}) {
  const insights = React.useMemo(() => computeInsights(report), [report]);

  return (
    <section className="grid gap-6">
      <SummaryCards summary={report.summary} />
      {report.results.length === 0 ? (
        <EmptyState
          message="No completed markets fell within this window for that wallet. Try widening the date range."
          actions={[
            ...(onTryYear ? [{ label: "Try last year", onClick: onTryYear }] : []),
            ...(onTryAllTime
              ? [{ label: "Try all-time", onClick: onTryAllTime }]
              : []),
          ]}
        />
      ) : (
        <>
          <InsightsRow insights={insights} capital={report.summary.copiedCapital} />
          <Tabs defaultValue="chart" className="w-full">
            <TabsList>
              <TabsTrigger value="chart" className="gap-2">
                <LineChart className="size-3.5" /> Performance
              </TabsTrigger>
              <TabsTrigger value="allocation" className="gap-2">
                <PieIcon className="size-3.5" /> Allocation
              </TabsTrigger>
              <TabsTrigger value="markets" className="gap-2">
                <TableIcon className="size-3.5" /> Markets
              </TabsTrigger>
            </TabsList>
            <TabsContent value="chart" className="mt-4">
              <div className="rounded-xl border p-4">
                <TimelineChart
                  timeline={report.timeline}
                  baseline={report.summary.copiedCapital}
                />
              </div>
            </TabsContent>
            <TabsContent value="allocation" className="mt-4">
              <div className="rounded-xl border p-6">
                <AllocationChart
                  results={report.results}
                  capital={report.summary.copiedCapital}
                  totalIn={report.summary.sourceTotalIn}
                />
              </div>
            </TabsContent>
            <TabsContent value="markets" className="mt-4">
              <MarketsTable
                results={report.results}
                totalIn={report.summary.sourceTotalIn}
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </section>
  );
}
