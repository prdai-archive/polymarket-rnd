package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

const (
	defaultGammaBaseURL = "https://gamma-api.polymarket.com"
	defaultDataBaseURL  = "https://data-api.polymarket.com"
	closedPositionsPage = 200
)

type PolymarketClient struct {
	httpClient *http.Client
	gammaBase  string
	dataBase   string
}

type Profile struct {
	ProxyWallet string `json:"proxyWallet"`
	Name        string `json:"name"`
	Pseudonym   string `json:"pseudonym"`
}

type ClosedPosition struct {
	ConditionID string  `json:"conditionId"`
	Title       string  `json:"title"`
	Outcome     string  `json:"outcome"`
	TotalBought float64 `json:"totalBought"`
	RealizedPnL float64 `json:"realizedPnl"`
	Timestamp   int64   `json:"timestamp"`
}

func NewPolymarketClient(httpClient *http.Client) *PolymarketClient {
	if httpClient == nil {
		httpClient = &http.Client{Timeout: 20 * time.Second}
	}
	return &PolymarketClient{
		httpClient: httpClient,
		gammaBase:  defaultGammaBaseURL,
		dataBase:   defaultDataBaseURL,
	}
}

func (c *PolymarketClient) GetProfile(ctx context.Context, address string) (Profile, error) {
	u, err := url.Parse(c.gammaBase + "/public-profile")
	if err != nil {
		return Profile{}, err
	}
	q := u.Query()
	q.Set("address", address)
	u.RawQuery = q.Encode()

	var profile Profile
	if err := c.getJSON(ctx, u.String(), &profile); err != nil {
		return Profile{}, err
	}
	if strings.TrimSpace(profile.ProxyWallet) == "" {
		return Profile{}, fmt.Errorf("wallet %s not found", address)
	}
	return profile, nil
}

func (c *PolymarketClient) GetAllClosedPositions(ctx context.Context, address string) ([]ClosedPosition, error) {
	var all []ClosedPosition

	for offset := 0; ; offset += closedPositionsPage {
		page, err := c.getClosedPositionsPage(ctx, address, offset, closedPositionsPage)
		if err != nil {
			return nil, err
		}
		all = append(all, page...)
		if len(page) < closedPositionsPage {
			break
		}
	}

	return all, nil
}

func (c *PolymarketClient) getClosedPositionsPage(ctx context.Context, address string, offset, limit int) ([]ClosedPosition, error) {
	u, err := url.Parse(c.dataBase + "/closed-positions")
	if err != nil {
		return nil, err
	}
	q := u.Query()
	q.Set("user", address)
	q.Set("offset", strconv.Itoa(offset))
	q.Set("limit", strconv.Itoa(limit))
	q.Set("sortBy", "TIMESTAMP")
	q.Set("sortDirection", "ASC")
	u.RawQuery = q.Encode()

	var positions []ClosedPosition
	if err := c.getJSON(ctx, u.String(), &positions); err != nil {
		return nil, err
	}
	return positions, nil
}

func (c *PolymarketClient) getJSON(ctx context.Context, rawURL string, target any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, rawURL, nil)
	if err != nil {
		return err
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("unexpected status %s from %s", resp.Status, rawURL)
	}

	if err := json.NewDecoder(resp.Body).Decode(target); err != nil {
		return fmt.Errorf("decode %s: %w", rawURL, err)
	}

	return nil
}
