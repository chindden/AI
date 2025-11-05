package model

import "time"

// PanSouLink represents a link in PanSouResult
type PanSouLink struct {
	URL string `json:"url"`
}

// PanSouResult represents a single result from pan search
type PanSouResult struct {
	Datetime string        `json:"datetime"`
	Content  string        `json:"content"`
	Tags     []string      `json:"tags"`
	Links    []PanSouLink  `json:"links"`
}

// PanSouMergedItem represents a merged item with combined information
type PanSouMergedItem struct {
	Note   string `json:"note"`
	Source string `json:"source"`
	URL    string `json:"url"`
}

// PanSouResponse represents the response from pan search
type PanSouResponse struct {
	Data struct {
		Results []PanSouResult `json:"results"`
	} `json:"data"`
	MergedByType map[string][]PanSouMergedItem `json:"merged_by_type"`
}

// TGSouResponse represents the response format for TGSou
type TGSouResponse struct {
	Items []interface{} `json:"items"`
}

// ParseDatetime parses the datetime string to time.Time
func (p *PanSouResult) ParseDatetime() (time.Time, error) {
	layouts := []string{
		"2006-01-02T15:04:05Z07:00",
		"2006-01-02T15:04:05Z",
		"2006-01-02T15:04:05",
		"2006-01-02 15:04:05",
	}

	for _, layout := range layouts {
		t, err := time.Parse(layout, p.Datetime)
		if err == nil {
			return t, nil
		}
	}

	// If no layout matches, try parsing as-is
	return time.Parse("2006-01-02T15:04:05", p.Datetime)
}
