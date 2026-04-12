package main

import (
	"fmt"
	"math"
	"os"
	"strings"
	"time"
)

func WriteCumulativeValueSVG(path string, timeline []TimelinePoint, baseline float64) error {
	const (
		width        = 1200.0
		height       = 680.0
		leftMargin   = 84.0
		rightMargin  = 40.0
		topMargin    = 64.0
		bottomMargin = 84.0
	)

	var b strings.Builder
	b.WriteString(fmt.Sprintf(`<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">`, int(width), int(height), int(width), int(height)))
	b.WriteString(`<rect width="100%" height="100%" fill="#fcfcf8"/>`)
	b.WriteString(`<text x="84" y="36" font-family="Menlo, Monaco, monospace" font-size="22" fill="#18181b">Copied Portfolio Value</text>`)
	b.WriteString(`<text x="84" y="58" font-family="Menlo, Monaco, monospace" font-size="12" fill="#52525b">Grouped by completed Polymarket market close time</text>`)

	if len(timeline) == 0 {
		b.WriteString(`<text x="84" y="130" font-family="Menlo, Monaco, monospace" font-size="15" fill="#52525b">No closed positions matched the selected time window.</text>`)
		b.WriteString(`</svg>`)
		return os.WriteFile(path, []byte(b.String()), 0o644)
	}

	minX := float64(timeline[0].CloseTimestamp)
	maxX := float64(timeline[len(timeline)-1].CloseTimestamp)
	if minX == maxX {
		minX--
		maxX++
	}

	minY := baseline
	maxY := baseline
	for _, point := range timeline {
		minY = math.Min(minY, point.PortfolioValue)
		maxY = math.Max(maxY, point.PortfolioValue)
	}
	if minY == maxY {
		minY -= 1
		maxY += 1
	}

	padding := (maxY - minY) * 0.08
	if padding == 0 {
		padding = 1
	}
	minY -= padding
	maxY += padding

	plotWidth := width - leftMargin - rightMargin
	plotHeight := height - topMargin - bottomMargin

	scaleX := func(ts float64) float64 {
		return leftMargin + ((ts - minX) / (maxX - minX) * plotWidth)
	}
	scaleY := func(val float64) float64 {
		return topMargin + ((maxY - val) / (maxY - minY) * plotHeight)
	}

	b.WriteString(fmt.Sprintf(`<rect x="%g" y="%g" width="%g" height="%g" fill="none" stroke="#d4d4d8" stroke-width="1"/>`, leftMargin, topMargin, plotWidth, plotHeight))

	baselineY := scaleY(baseline)
	b.WriteString(fmt.Sprintf(`<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="#a1a1aa" stroke-width="1" stroke-dasharray="6 6"/>`, leftMargin, baselineY, width-rightMargin, baselineY))

	yTicks := []float64{
		minY,
		minY + (maxY-minY)*0.25,
		minY + (maxY-minY)*0.5,
		minY + (maxY-minY)*0.75,
		maxY,
	}
	for _, tick := range yTicks {
		y := scaleY(tick)
		b.WriteString(fmt.Sprintf(`<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="#e4e4e7" stroke-width="1"/>`, leftMargin, y, width-rightMargin, y))
		b.WriteString(fmt.Sprintf(`<text x="%g" y="%g" text-anchor="end" font-family="Menlo, Monaco, monospace" font-size="12" fill="#52525b">%s</text>`, leftMargin-10, y+4, formatFloat(tick)))
	}

	startLabel := timeline[0].CloseTime.Format(time.DateOnly)
	endLabel := timeline[len(timeline)-1].CloseTime.Format(time.DateOnly)
	b.WriteString(fmt.Sprintf(`<text x="%g" y="%g" font-family="Menlo, Monaco, monospace" font-size="12" fill="#52525b">%s</text>`, leftMargin, height-30, startLabel))
	b.WriteString(fmt.Sprintf(`<text x="%g" y="%g" text-anchor="end" font-family="Menlo, Monaco, monospace" font-size="12" fill="#52525b">%s</text>`, width-rightMargin, height-30, endLabel))

	var pathData strings.Builder
	for i, point := range timeline {
		x := scaleX(float64(point.CloseTimestamp))
		y := scaleY(point.PortfolioValue)
		if i == 0 {
			pathData.WriteString(fmt.Sprintf("M %.2f %.2f", x, y))
		} else {
			pathData.WriteString(fmt.Sprintf(" L %.2f %.2f", x, y))
		}
	}
	b.WriteString(fmt.Sprintf(`<path d="%s" fill="none" stroke="#0f766e" stroke-width="3"/>`, pathData.String()))

	for _, point := range timeline {
		x := scaleX(float64(point.CloseTimestamp))
		y := scaleY(point.PortfolioValue)
		b.WriteString(fmt.Sprintf(`<circle cx="%g" cy="%g" r="3.5" fill="#0f766e"/>`, x, y))
	}

	last := timeline[len(timeline)-1]
	b.WriteString(fmt.Sprintf(`<text x="%g" y="%g" text-anchor="end" font-family="Menlo, Monaco, monospace" font-size="12" fill="#18181b">Final: %s USDC (%s%%)</text>`, width-rightMargin, topMargin-18, formatFloat(last.PortfolioValue), formatFloat(last.ROIPct)))
	b.WriteString(`</svg>`)

	return os.WriteFile(path, []byte(b.String()), 0o644)
}
