package main

import (
	"math"
	"testing"
	"time"
)

func TestGroupClosedPositions(t *testing.T) {
	rows := []ClosedPosition{
		{
			ConditionID: "market-1",
			Title:       "BTC Up or Down",
			Outcome:     "Up",
			TotalBought: 100,
			RealizedPnL: 25,
			Timestamp:   1700000000,
		},
		{
			ConditionID: "market-1",
			Title:       "BTC Up or Down",
			Outcome:     "Down",
			TotalBought: 50,
			RealizedPnL: -10,
			Timestamp:   1700000000,
		},
		{
			ConditionID: "market-2",
			Title:       "ETH Up or Down",
			Outcome:     "Up",
			TotalBought: 40,
			RealizedPnL: -5,
			Timestamp:   1700001000,
		},
	}

	grouped := GroupClosedPositions(rows)
	if len(grouped) != 2 {
		t.Fatalf("expected 2 grouped markets, got %d", len(grouped))
	}

	first := grouped[0]
	if first.ConditionID != "market-1" {
		t.Fatalf("expected first market to be market-1, got %s", first.ConditionID)
	}
	if first.TotalIn != 150 {
		t.Fatalf("expected total in 150, got %f", first.TotalIn)
	}
	if first.RealizedPnL != 15 {
		t.Fatalf("expected pnl 15, got %f", first.RealizedPnL)
	}
	if first.TotalOut != 165 {
		t.Fatalf("expected total out 165, got %f", first.TotalOut)
	}
	if len(first.Outcomes) != 2 {
		t.Fatalf("expected both outcomes, got %v", first.Outcomes)
	}
}

func TestBuildAnalysisReport(t *testing.T) {
	results := []MarketResult{
		{
			ConditionID:    "market-1",
			Title:          "BTC",
			CloseTimestamp: 1700000000,
			CloseTime:      time.Unix(1700000000, 0).UTC(),
			TotalIn:        200,
			RealizedPnL:    40,
			TotalOut:       240,
			ROIPct:         20,
		},
		{
			ConditionID:    "market-2",
			Title:          "ETH",
			CloseTimestamp: 1700001000,
			CloseTime:      time.Unix(1700001000, 0).UTC(),
			TotalIn:        100,
			RealizedPnL:    -10,
			TotalOut:       90,
			ROIPct:         -10,
		},
	}

	report := BuildAnalysisReport(Profile{ProxyWallet: "0xabc", Name: "name", Pseudonym: "pseudo"}, 300, time.Unix(0, 0).UTC(), time.Unix(1, 0).UTC(), results)

	if report.Summary.SourceTotalIn != 300 {
		t.Fatalf("expected source total in 300, got %f", report.Summary.SourceTotalIn)
	}
	if report.Summary.CopiedFinalValue != 330 {
		t.Fatalf("expected copied final value 330, got %f", report.Summary.CopiedFinalValue)
	}
	if len(report.Timeline) != 2 {
		t.Fatalf("expected 2 timeline points, got %d", len(report.Timeline))
	}
	if diff := math.Abs(report.Results[0].CopiedIn - 200); diff > 1e-9 {
		t.Fatalf("expected first copied in 200, got %f", report.Results[0].CopiedIn)
	}
	if diff := math.Abs(report.Results[1].CopiedPnL - (-10)); diff > 1e-9 {
		t.Fatalf("expected second copied pnl -10, got %f", report.Results[1].CopiedPnL)
	}
}

func TestParseTimeInput(t *testing.T) {
	start, err := parseTimeInput("2025-12-17", false)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	end, err := parseTimeInput("2025-12-17", true)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if start.Format(time.RFC3339) != "2025-12-17T00:00:00Z" {
		t.Fatalf("unexpected start value: %s", start.Format(time.RFC3339))
	}
	if end.Format(time.RFC3339) != "2025-12-18T00:00:00Z" {
		t.Fatalf("unexpected end value: %s", end.Format(time.RFC3339))
	}
}
