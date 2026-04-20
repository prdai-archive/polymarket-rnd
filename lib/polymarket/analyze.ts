import type {
  AnalysisReport,
  AnalysisSummary,
  ClosedPosition,
  MarketResult,
  Profile,
  TimelinePoint,
} from "./types";

export function filterClosedPositions(
  rows: ClosedPosition[],
  start: Date,
  end: Date,
): ClosedPosition[] {
  const startMs = start.getTime();
  const endMs = end.getTime();
  return rows.filter((row) => {
    const closedMs = row.timestamp * 1000;
    return closedMs >= startMs && closedMs < endMs;
  });
}

export function groupClosedPositions(rows: ClosedPosition[]): MarketResult[] {
  type Acc = {
    result: MarketResult;
    outcomeIndex: Set<string>;
  };

  const grouped = new Map<string, Acc>();

  for (const row of rows) {
    let acc = grouped.get(row.conditionId);
    if (!acc) {
      acc = {
        result: {
          conditionId: row.conditionId,
          title: row.title,
          closeTimestamp: row.timestamp,
          closeTime: new Date(row.timestamp * 1000).toISOString(),
          outcomes: [],
          sourceRows: 0,
          totalIn: 0,
          realizedPnl: 0,
          totalOut: 0,
          roiPct: 0,
          copiedIn: 0,
          copiedPnl: 0,
          copiedOut: 0,
        },
        outcomeIndex: new Set(),
      };
      grouped.set(row.conditionId, acc);
    }

    if (!acc.result.title && row.title) {
      acc.result.title = row.title;
    }
    if (row.timestamp > acc.result.closeTimestamp) {
      acc.result.closeTimestamp = row.timestamp;
      acc.result.closeTime = new Date(row.timestamp * 1000).toISOString();
    }

    acc.result.sourceRows += 1;
    acc.result.totalIn += row.totalBought;
    acc.result.realizedPnl += row.realizedPnl;

    const outcome = row.outcome?.trim();
    if (outcome && !acc.outcomeIndex.has(outcome)) {
      acc.outcomeIndex.add(outcome);
      acc.result.outcomes.push(outcome);
    }
  }

  const results: MarketResult[] = [];
  for (const acc of grouped.values()) {
    acc.result.outcomes.sort();
    acc.result.totalOut = acc.result.totalIn + acc.result.realizedPnl;
    if (acc.result.totalIn > 0) {
      acc.result.roiPct = (acc.result.realizedPnl / acc.result.totalIn) * 100;
    }
    results.push(acc.result);
  }

  results.sort((a, b) => {
    if (a.closeTimestamp === b.closeTimestamp) {
      return a.title.localeCompare(b.title);
    }
    return a.closeTimestamp - b.closeTimestamp;
  });

  return results;
}

export function buildAnalysisReport(
  profile: Profile,
  capital: number,
  start: Date,
  end: Date,
  results: MarketResult[],
): AnalysisReport {
  const labelParts: string[] = [];
  const name = profile.name?.trim();
  const pseudonym = profile.pseudonym?.trim();
  if (name) labelParts.push(name);
  if (pseudonym) labelParts.push(pseudonym);
  const profileLabel = labelParts.length > 0 ? labelParts.join(" / ") : profile.proxyWallet;

  const summary: AnalysisSummary = {
    address: profile.proxyWallet,
    profileLabel,
    start: start.toISOString(),
    end: end.toISOString(),
    marketCount: results.length,
    sourceTotalIn: 0,
    sourceTotalOut: 0,
    sourceTotalPnl: 0,
    sourceRoiPct: 0,
    copiedCapital: capital,
    copiedFinalValue: capital,
    copiedTotalPnl: 0,
    copiedRoiPct: 0,
  };

  for (const r of results) {
    summary.sourceTotalIn += r.totalIn;
    summary.sourceTotalOut += r.totalOut;
    summary.sourceTotalPnl += r.realizedPnl;
  }

  if (summary.sourceTotalIn > 0) {
    summary.sourceRoiPct = (summary.sourceTotalPnl / summary.sourceTotalIn) * 100;
    for (const r of results) {
      const weight = r.totalIn / summary.sourceTotalIn;
      r.copiedIn = capital * weight;
      r.copiedPnl = r.copiedIn * (r.roiPct / 100);
      r.copiedOut = r.copiedIn + r.copiedPnl;
      summary.copiedTotalPnl += r.copiedPnl;
    }
  }

  summary.copiedFinalValue = capital + summary.copiedTotalPnl;
  if (capital > 0) {
    summary.copiedRoiPct = (summary.copiedTotalPnl / capital) * 100;
  }

  const timeline = buildTimeline(results, capital);

  return { summary, results, timeline };
}

export function buildTimeline(
  results: MarketResult[],
  startingCapital: number,
): TimelinePoint[] {
  const timeline: TimelinePoint[] = [];
  let cumulativePnl = 0;

  for (const r of results) {
    cumulativePnl += r.copiedPnl;
    const value = startingCapital + cumulativePnl;
    const roiPct = startingCapital > 0 ? (cumulativePnl / startingCapital) * 100 : 0;
    timeline.push({
      closeTime: r.closeTime,
      closeTimestamp: r.closeTimestamp,
      conditionId: r.conditionId,
      title: r.title,
      cumulativePnl,
      portfolioValue: value,
      roiPct,
    });
  }

  return timeline;
}
