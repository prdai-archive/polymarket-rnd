export interface Profile {
  proxyWallet: string;
  name?: string;
  pseudonym?: string;
}

export interface ClosedPosition {
  conditionId: string;
  title: string;
  outcome: string;
  totalBought: number;
  realizedPnl: number;
  timestamp: number;
}

export interface MarketResult {
  closeTime: string; // ISO
  closeTimestamp: number;
  conditionId: string;
  title: string;
  outcomes: string[];
  sourceRows: number;
  totalIn: number;
  realizedPnl: number;
  totalOut: number;
  roiPct: number;
  copiedIn: number;
  copiedPnl: number;
  copiedOut: number;
}

export interface TimelinePoint {
  closeTime: string;
  closeTimestamp: number;
  conditionId: string;
  title: string;
  cumulativePnl: number;
  portfolioValue: number;
  roiPct: number;
}

export interface AnalysisSummary {
  address: string;
  profileLabel: string;
  start: string;
  end: string;
  marketCount: number;
  sourceTotalIn: number;
  sourceTotalOut: number;
  sourceTotalPnl: number;
  sourceRoiPct: number;
  copiedCapital: number;
  copiedFinalValue: number;
  copiedTotalPnl: number;
  copiedRoiPct: number;
}

export interface AnalysisReport {
  summary: AnalysisSummary;
  results: MarketResult[];
  timeline: TimelinePoint[];
}

export interface AnalyzeRequest {
  address: string;
  capital: number;
  start: string; // ISO
  end: string; // ISO
}
