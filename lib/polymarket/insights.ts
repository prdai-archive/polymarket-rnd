import type { AnalysisReport, MarketResult, TimelinePoint } from "./types";

export interface Insights {
  wins: number;
  losses: number;
  ties: number;
  hitRatePct: number;
  bestMarket: MarketResult | null;
  worstMarket: MarketResult | null;
  maxDrawdownPct: number; // largest peak-to-trough drop in copied portfolio value, as % of capital
  longestWinStreak: number;
  longestLossStreak: number;
  averageMarketPnl: number;
  largestPosition: MarketResult | null;
}

export function computeInsights(report: AnalysisReport): Insights {
  const { results, summary, timeline } = report;

  let wins = 0;
  let losses = 0;
  let ties = 0;
  let bestMarket: MarketResult | null = null;
  let worstMarket: MarketResult | null = null;
  let largestPosition: MarketResult | null = null;
  let totalPnl = 0;

  for (const r of results) {
    if (r.realizedPnl > 0) wins++;
    else if (r.realizedPnl < 0) losses++;
    else ties++;

    totalPnl += r.copiedPnl;
    if (!bestMarket || r.copiedPnl > bestMarket.copiedPnl) bestMarket = r;
    if (!worstMarket || r.copiedPnl < worstMarket.copiedPnl) worstMarket = r;
    if (!largestPosition || r.copiedIn > largestPosition.copiedIn) largestPosition = r;
  }

  const decided = wins + losses;
  const hitRatePct = decided > 0 ? (wins / decided) * 100 : 0;

  const { longestWinStreak, longestLossStreak } = computeStreaks(results);
  const maxDrawdownPct = computeMaxDrawdownPct(timeline, summary.copiedCapital);

  return {
    wins,
    losses,
    ties,
    hitRatePct,
    bestMarket,
    worstMarket,
    maxDrawdownPct,
    longestWinStreak,
    longestLossStreak,
    averageMarketPnl: results.length > 0 ? totalPnl / results.length : 0,
    largestPosition,
  };
}

function computeStreaks(results: MarketResult[]) {
  let longestWinStreak = 0;
  let longestLossStreak = 0;
  let curWin = 0;
  let curLoss = 0;
  for (const r of results) {
    if (r.realizedPnl > 0) {
      curWin++;
      curLoss = 0;
      if (curWin > longestWinStreak) longestWinStreak = curWin;
    } else if (r.realizedPnl < 0) {
      curLoss++;
      curWin = 0;
      if (curLoss > longestLossStreak) longestLossStreak = curLoss;
    } else {
      curWin = 0;
      curLoss = 0;
    }
  }
  return { longestWinStreak, longestLossStreak };
}

function computeMaxDrawdownPct(timeline: TimelinePoint[], capital: number): number {
  if (capital <= 0 || timeline.length === 0) return 0;
  let peak = capital;
  let maxDd = 0;
  for (const p of timeline) {
    if (p.portfolioValue > peak) peak = p.portfolioValue;
    const dd = (peak - p.portfolioValue) / peak;
    if (dd > maxDd) maxDd = dd;
  }
  return maxDd * 100;
}
