package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const (
	defaultOutputDir = "out"
	defaultAddress   = "0xd0d6053c3c37e727402d84c14069780d360993aa"
)

func main() {
	if err := run(os.Args[1:]); err != nil {
		fmt.Fprintf(os.Stderr, "error: %v\n", err)
		os.Exit(1)
	}
}

func run(args []string) error {
	if len(args) == 0 {
		return usageError("")
	}

	switch args[0] {
	case "analyze":
		return runAnalyze(args[1:])
	case "-h", "--help", "help":
		return usageError("")
	default:
		return usageError(fmt.Sprintf("unknown command %q", args[0]))
	}
}

func runAnalyze(args []string) error {
	fs := flag.NewFlagSet("analyze", flag.ContinueOnError)
	fs.SetOutput(os.Stderr)

	address := fs.String("address", defaultAddress, "Polymarket wallet address")
	capital := fs.Float64("capital", 0, "Capital to allocate across completed bets in USDC")
	startRaw := fs.String("start", "", "Start time (RFC3339 or YYYY-MM-DD)")
	endRaw := fs.String("end", "", "End time (RFC3339 or YYYY-MM-DD)")
	outDir := fs.String("out", defaultOutputDir, "Output directory")

	if err := fs.Parse(args); err != nil {
		return err
	}

	if strings.TrimSpace(*address) == "" {
		return errors.New("--address is required")
	}
	if *capital <= 0 {
		return errors.New("--capital must be greater than 0")
	}
	if strings.TrimSpace(*startRaw) == "" || strings.TrimSpace(*endRaw) == "" {
		return errors.New("--start and --end are required")
	}

	start, err := parseTimeInput(*startRaw, false)
	if err != nil {
		return fmt.Errorf("parse --start: %w", err)
	}
	end, err := parseTimeInput(*endRaw, true)
	if err != nil {
		return fmt.Errorf("parse --end: %w", err)
	}
	if !start.Before(end) {
		return errors.New("--start must be before --end")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()

	client := NewPolymarketClient(nil)

	profile, err := client.GetProfile(ctx, *address)
	if err != nil {
		return fmt.Errorf("fetch profile: %w", err)
	}

	rows, err := client.GetAllClosedPositions(ctx, *address)
	if err != nil {
		return fmt.Errorf("fetch closed positions: %w", err)
	}

	filtered := FilterClosedPositions(rows, start, end)
	results := GroupClosedPositions(filtered)
	report := BuildAnalysisReport(profile, *capital, start, end, results)

	if err := os.MkdirAll(*outDir, 0o755); err != nil {
		return fmt.Errorf("create output directory: %w", err)
	}

	if err := WriteMarketsCSV(filepath.Join(*outDir, "markets.csv"), report.Results); err != nil {
		return fmt.Errorf("write markets.csv: %w", err)
	}
	if err := WriteTimelineCSV(filepath.Join(*outDir, "timeline.csv"), report.Timeline); err != nil {
		return fmt.Errorf("write timeline.csv: %w", err)
	}
	if err := WriteSummaryJSON(filepath.Join(*outDir, "summary.json"), report.Summary); err != nil {
		return fmt.Errorf("write summary.json: %w", err)
	}
	if err := WriteCumulativeValueSVG(filepath.Join(*outDir, "cumulative-value.svg"), report.Timeline, report.Summary.CopiedCapital); err != nil {
		return fmt.Errorf("write cumulative-value.svg: %w", err)
	}

	printSummary(*outDir, report)
	return nil
}

func printSummary(outDir string, report AnalysisReport) {
	fmt.Printf("Wallet: %s", report.Summary.Address)
	if report.Summary.ProfileLabel != "" {
		fmt.Printf(" (%s)", report.Summary.ProfileLabel)
	}
	fmt.Println()
	fmt.Printf("Window: %s to %s\n", report.Summary.Start, report.Summary.End)
	fmt.Printf("Completed markets: %d\n", report.Summary.MarketCount)
	fmt.Printf("Source total in: %s USDC\n", formatFloat(report.Summary.SourceTotalIn))
	fmt.Printf("Source total out: %s USDC\n", formatFloat(report.Summary.SourceTotalOut))
	fmt.Printf("Source PnL: %s USDC (%s%%)\n", formatFloat(report.Summary.SourceTotalPnL), formatFloat(report.Summary.SourceROIPct))
	fmt.Printf("Copied capital: %s USDC\n", formatFloat(report.Summary.CopiedCapital))
	fmt.Printf("Copied final value: %s USDC\n", formatFloat(report.Summary.CopiedFinalValue))
	fmt.Printf("Copied PnL: %s USDC (%s%%)\n", formatFloat(report.Summary.CopiedTotalPnL), formatFloat(report.Summary.CopiedROIPct))
	fmt.Printf("Outputs: %s\n", outDir)
}

func usageError(prefix string) error {
	var b strings.Builder
	if prefix != "" {
		b.WriteString(prefix)
		b.WriteString("\n\n")
	}
	b.WriteString("Usage:\n")
	b.WriteString("  polymarket-rnd analyze --address 0x... --capital 1000 --start 2025-12-17 --end 2026-01-01 --out ./out\n")
	b.WriteString("\n")
	b.WriteString("Flags:\n")
	b.WriteString("  --address  Polymarket wallet address\n")
	b.WriteString("  --capital  Capital in USDC to mirror across completed bets\n")
	b.WriteString("  --start    Start time (RFC3339 or YYYY-MM-DD)\n")
	b.WriteString("  --end      End time (RFC3339 or YYYY-MM-DD)\n")
	b.WriteString("  --out      Output directory (default ./out)\n")
	return errors.New(strings.TrimSpace(b.String()))
}
