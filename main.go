package main

import (
	"fmt"
	"io"
	"net/http"
)

func main() {
	url := "https://gamma-api.polymarket.com/public-profile?address=0xd0d6053c3c37e727402d84c14069780d360993aa"
	req, _ := http.NewRequest("GET", url, nil)
	res, _ := http.DefaultClient.Do(req)
	defer res.Body.Close()
	body, _ := io.ReadAll(res.Body)
	fmt.Println(string(body))
}
