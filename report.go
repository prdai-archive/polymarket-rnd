package main

import (
	"encoding/csv"
	"encoding/json"
	"fmt"
	"os"
	"sort"
	"strconv"
	"strings"
	"time"
)

type MarketResult struct {
	CloseTime      time.Time `json:"closeTime"`
	CloseTimestamp int64     `json:"closeTimestamp"`
	ConditionID    string    `json:"conditionId"`
	Title          string    `json:"title"`
	Outcomes       []string  `json:"outcomes"`
	SourceRows     int       `json:"sourceRows"`
	TotalIn        float64   `json:"totalIn"`
	RealizedPnL    float64   `json:"realizedPnl"`
	TotalOut       float64   `json:"totalOut"`
	ROIPct         float64   `json:"roiPct"`
	CopiedIn       float64   `json:"copiedIn"`
	CopiedPnL      float64   `json:"copiedPnl"`
	CopiedOut      float64   `json:"copiedOut"`
}

type TimelinePoint struct {
	CloseTime      time.Time `json:"closeTime"`
	CloseTimestamp int64     `json:"closeTimestamp"`
	ConditionID    string    `json:"conditionId"`
	Title          string    `json:"title"`
	CumulativePnL  float64   `json:"cumulativePnL"`
	PortfolioValue float64   `json:"portfolioValue"`
	ROIPct         float64   `json:"roiPct"`
}

type AnalysisSummary struct {
	Address          string  `json:"address"`
	ProfileLabel     string  `json:"profileLabel"`
	Start            string  `json:"start"`
	End              string  `json:"end"`
	MarketCount      int     `json:"marketCount"`
	SourceTotalIn    float64 `json:"sourceTotalIn"`
	SourceTotalOut   float64 `json:"sourceTotalOut"`
	SourceTotalPnL   float64 `json:"sourceTotalPnl"`
	SourceROIPct     float64 `json:"sourceRoiPct"`
	CopiedCapital    float64 `json:"copiedCapital"`
	CopiedFinalValue float64 `json:"copiedFinalValue"`
	CopiedTotalPnL   float64 `json:"copiedTotalPnl"`
	CopiedROIPct     float64 `json:"copiedRoiPct"`
}

type AnalysisReport struct {
	Summary  AnalysisSummary `json:"summary"`
	Results  []MarketResult  `json:"results"`
	Timeline []TimelinePoint `json:"timeline"`
}

func FilterClosedPositions(rows []ClosedPosition, start, end time.Time) []ClosedPosition {
	filtered := make([]ClosedPosition, 0, len(rows))
	for _, row := range rows {
		closedAt := time.Unix(row.Timestamp, 0).UTC()
		if !closedAt.Before(start) && closedAt.Before(end) {
			filtered = append(filtered, row)
		}
	}
	return filtered
}

func GroupClosedPositions(rows []ClosedPosition) []MarketResult {
	type accumulator struct {
		result       MarketResult
		outcomeIndex map[string]struct{}
	}

	grouped := make(map[string]*accumulator, len(rows))

	for _, row := range rows {
		acc, exists := grouped[row.ConditionID]
		if !exists {
			acc = &accumulator{
				result: MarketResult{
					ConditionID:    row.ConditionID,
					Title:          row.Title,
					CloseTimestamp: row.Timestamp,
					CloseTime:      time.Unix(row.Timestamp, 0).UTC(),
				},
				outcomeIndex: make(map[string]struct{}),
			}
			grouped[row.ConditionID] = acc
		}

		if acc.result.Title == "" {
			acc.result.Title = row.Title
		}
		if row.Timestamp > acc.result.CloseTimestamp {
			acc.result.CloseTimestamp = row.Timestamp
			acc.result.CloseTime = time.Unix(row.Timestamp, 0).UTC()
		}

		acc.result.SourceRows++
		acc.result.TotalIn += row.TotalBought
		acc.result.RealizedPnL += row.RealizedPnL

		if outcome := strings.TrimSpace(row.Outcome); outcome != "" {
			if _, seen := acc.outcomeIndex[outcome]; !seen {
				acc.outcomeIndex[outcome] = struct{}{}
				acc.result.Outcomes = append(acc.result.Outcomes, outcome)
			}
		}
	}

	results := make([]MarketResult, 0, len(grouped))
	for _, acc := range grouped {
		sort.Strings(acc.result.Outcomes)
		acc.result.TotalOut = acc.result.TotalIn + acc.result.RealizedPnL
		if acc.result.TotalIn > 0 {
			acc.result.ROIPct = (acc.result.RealizedPnL / acc.result.TotalIn) * 100
		}
		results = append(results, acc.result)
	}

	sort.Slice(results, func(i, j int) bool {
		if results[i].CloseTimestamp == results[j].CloseTimestamp {
			return results[i].Title < results[j].Title
		}
		return results[i].CloseTimestamp < results[j].CloseTimestamp
	})

	return results
}

func BuildAnalysisReport(profile Profile, capital float64, start, end time.Time, results []MarketResult) AnalysisReport {
	label := strings.TrimSpace(profile.Pseudonym)
	if name := strings.TrimSpace(profile.Name); name != "" {
		if label != "" {
			label = name + " / " + label
		} else {
			label = name
		}
	}
	if label == "" {
		label = profile.ProxyWallet
	}

	summary := AnalysisSummary{
		Address:       profile.ProxyWallet,
		ProfileLabel:  label,
		Start:         start.UTC().Format(time.RFC3339),
		End:           end.UTC().Format(time.RFC3339),
		MarketCount:   len(results),
		CopiedCapital: capital,
	}

	for _, result := range results {
		summary.SourceTotalIn += result.TotalIn
		summary.SourceTotalOut += result.TotalOut
		summary.SourceTotalPnL += result.RealizedPnL
	}

	if summary.SourceTotalIn > 0 {
		summary.SourceROIPct = (summary.SourceTotalPnL / summary.SourceTotalIn) * 100
		for i := range results {
			weight := results[i].TotalIn / summary.SourceTotalIn
			results[i].CopiedIn = capital * weight
			results[i].CopiedPnL = results[i].CopiedIn * (results[i].ROIPct / 100)
			results[i].CopiedOut = results[i].CopiedIn + results[i].CopiedPnL
			summary.CopiedTotalPnL += results[i].CopiedPnL
		}
	}

	summary.CopiedFinalValue = capital + summary.CopiedTotalPnL
	if capital > 0 {
		summary.CopiedROIPct = (summary.CopiedTotalPnL / capital) * 100
	}

	timeline := BuildTimeline(results, capital)
	return AnalysisReport{
		Summary:  summary,
		Results:  results,
		Timeline: timeline,
	}
}

func BuildTimeline(results []MarketResult, startingCapital float64) []TimelinePoint {
	timeline := make([]TimelinePoint, 0, len(results))
	cumulativePnL := 0.0

	for _, result := range results {
		cumulativePnL += result.CopiedPnL
		value := startingCapital + cumulativePnL
		roiPct := 0.0
		if startingCapital > 0 {
			roiPct = (cumulativePnL / startingCapital) * 100
		}

		timeline = append(timeline, TimelinePoint{
			CloseTime:      result.CloseTime,
			CloseTimestamp: result.CloseTimestamp,
			ConditionID:    result.ConditionID,
			Title:          result.Title,
			CumulativePnL:  cumulativePnL,
			PortfolioValue: value,
			ROIPct:         roiPct,
		})
	}

	return timeline
}

func WriteMarketsCSV(path string, results []MarketResult) error {
	file, err := os.Create(path)
	if err != nil {
		return err
	}
	defer file.Close()

	writer := csv.NewWriter(file)
	defer writer.Flush()

	header := []string{
		"close_time",
		"condition_id",
		"title",
		"outcomes",
		"source_rows",
		"total_in",
		"realized_pnl",
		"total_out",
		"roi_pct",
		"copied_in",
		"copied_pnl",
		"copied_out",
	}
	if err := writer.Write(header); err != nil {
		return err
	}

	for _, result := range results {
		record := []string{
			result.CloseTime.Format(time.RFC3339),
			result.ConditionID,
			result.Title,
			strings.Join(result.Outcomes, "|"),
			strconv.Itoa(result.SourceRows),
			formatFloat(result.TotalIn),
			formatFloat(result.RealizedPnL),
			formatFloat(result.TotalOut),
			formatFloat(result.ROIPct),
			formatFloat(result.CopiedIn),
			formatFloat(result.CopiedPnL),
			formatFloat(result.CopiedOut),
		}
		if err := writer.Write(record); err != nil {
			return err
		}
	}

	return writer.Error()
}

func WriteTimelineCSV(path string, timeline []TimelinePoint) error {
	file, err := os.Create(path)
	if err != nil {
		return err
	}
	defer file.Close()

	writer := csv.NewWriter(file)
	defer writer.Flush()

	header := []string{
		"close_time",
		"condition_id",
		"title",
		"cumulative_pnl",
		"portfolio_value",
		"roi_pct",
	}
	if err := writer.Write(header); err != nil {
		return err
	}

	for _, point := range timeline {
		record := []string{
			point.CloseTime.Format(time.RFC3339),
			point.ConditionID,
			point.Title,
			formatFloat(point.CumulativePnL),
			formatFloat(point.PortfolioValue),
			formatFloat(point.ROIPct),
		}
		if err := writer.Write(record); err != nil {
			return err
		}
	}

	return writer.Error()
}

func WriteSummaryJSON(path string, summary AnalysisSummary) error {
	data, err := json.MarshalIndent(summary, "", "  ")
	if err != nil {
		return err
	}
	data = append(data, '\n')
	return os.WriteFile(path, data, 0o644)
}

func formatFloat(value float64) string {
	return strconv.FormatFloat(value, 'f', 6, 64)
}

func parseTimeInput(value string, endExclusive bool) (time.Time, error) {
	value = strings.TrimSpace(value)
	layouts := []string{
		time.RFC3339,
		"2006-01-02",
	}

	for _, layout := range layouts {
		t, err := time.Parse(layout, value)
		if err != nil {
			continue
		}
		if layout == "2006-01-02" && endExclusive {
			return t.UTC().Add(24 * time.Hour), nil
		}
		return t.UTC(), nil
	}

	return time.Time{}, fmt.Errorf("unsupported time %q", value)
}
