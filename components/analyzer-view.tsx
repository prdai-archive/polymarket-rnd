"use client";

import * as React from "react";
import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AnalyzerForm, type AnalyzerFormHandle } from "@/components/analyzer-form";
import { ResultsSkeleton } from "@/components/results-skeleton";
import { ResultsView } from "@/components/results-view";
import type { AnalysisReport } from "@/lib/polymarket/types";

export function AnalyzerView() {
  const [loading, setLoading] = React.useState(false);
  const [report, setReport] = React.useState<AnalysisReport | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const formRef = React.useRef<AnalyzerFormHandle>(null);

  return (
    <div className="grid gap-6">
      <AnalyzerForm
        ref={formRef}
        loading={loading}
        onLoadingChange={(v) => {
          setLoading(v);
          if (v) setError(null);
        }}
        onResult={(r) => {
          setReport(r);
          setError(null);
        }}
        onError={setError}
      />

      {error ? (
        <Alert variant="destructive">
          <CircleAlert className="size-4" />
          <AlertTitle>Could not analyze that wallet</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {loading ? <ResultsSkeleton /> : null}

      {!loading && report ? (
        <ResultsView
          report={report}
          onTryYear={() => formRef.current?.applyPresetAndSubmit("year")}
          onTryAllTime={() => formRef.current?.applyPresetAndSubmit("all-time")}
        />
      ) : null}
    </div>
  );
}
