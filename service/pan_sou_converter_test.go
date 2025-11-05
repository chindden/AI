package service

import (
	"strings"
	"testing"

	"github.com/chindden/AI/model"
)

func TestConvertPanSouToTGSou(t *testing.T) {
	// Create test data
	panResp := &model.PanSouResponse{
		Data: struct {
			Results []model.PanSouResult `json:"results"`
		}{
			Results: []model.PanSouResult{
				{
					Datetime: "2025-09-28T06:23:02",
					Content:  "探索神秘酒店，解开诡异谜团。体验沉浸式恐怖冒险，挑战你的胆量与智慧。",
					Tags:     []string{"恐怖冒险", "闹鬼酒店", "Steam平台"},
					Links: []model.PanSouLink{
						{URL: "https://pan.quark.cn/s/57c572d1d733"},
					},
				},
				{
					Datetime: "2025-09-25T05:56:14",
					Content:  "一位独自抚养两个孩子的单亲妈妈努力经营着一家闹鬼的酒店...",
					Tags:     []string{"酒店有鬼", "动画", "喜剧", "美剧"},
					Links: []model.PanSouLink{
						{URL: "https://pan.quark.cn/s/952a4ede6379"},
					},
				},
			},
		},
		MergedByType: map[string][]model.PanSouMergedItem{
			"default": {
				{
					Note:   "《闹鬼酒店》",
					Source: "oyrobin",
					URL:    "https://pan.quark.cn/s/57c572d1d733",
				},
				{
					Note:   "名称：闹鬼酒店 / 酒店有鬼 (2025) 1080P 全集 内嵌简繁字幕",
					Source: "oyrobin",
					URL:    "https://pan.quark.cn/s/952a4ede6379",
				},
			},
		},
	}

	result := ConvertPanSouToTGSou(panResp)

	// Verify result is not empty
	if result == "" {
		t.Error("Expected non-empty result, got empty string")
	}

	// Split by lines and check count
	lines := strings.Split(result, "\n")
	if len(lines) != 2 {
		t.Errorf("Expected 2 lines, got %d", len(lines))
	}

	// Check first line format
	firstLine := lines[0]
	if !strings.Contains(firstLine, "2025-09-28T06:23:02") {
		t.Errorf("First line should contain datetime, got: %s", firstLine)
	}

	if !strings.Contains(firstLine, "oyrobin") {
		t.Errorf("First line should contain plugin name 'oyrobin', got: %s", firstLine)
	}

	if !strings.Contains(firstLine, "00000,:I") {
		t.Errorf("First line should end with message ID, got: %s", firstLine)
	}

	if !strings.Contains(firstLine, "《闹鬼酒店》") {
		t.Errorf("First line should contain title, got: %s", firstLine)
	}

	if !strings.Contains(firstLine, "#恐怖冒险") {
		t.Errorf("First line should contain tags, got: %s", firstLine)
	}
}

func TestConvertPanSouToTGSouNil(t *testing.T) {
	result := ConvertPanSouToTGSou(nil)
	if result != "" {
		t.Errorf("Expected empty string for nil input, got: %s", result)
	}
}

func TestConvertPanSouToTGSouEmpty(t *testing.T) {
	panResp := &model.PanSouResponse{}
	result := ConvertPanSouToTGSou(panResp)
	if result != "" {
		t.Errorf("Expected empty string for empty input, got: %s", result)
	}
}

func TestFormatTags(t *testing.T) {
	tests := []struct {
		name     string
		tags     []string
		expected string
	}{
		{
			name:     "multiple tags",
			tags:     []string{"tag1", "tag2", "tag3"},
			expected: "#tag1 #tag2 #tag3",
		},
		{
			name:     "single tag",
			tags:     []string{"tag1"},
			expected: "#tag1",
		},
		{
			name:     "empty tags",
			tags:     []string{},
			expected: "",
		},
		{
			name:     "tags with empty strings",
			tags:     []string{"tag1", "", "tag2"},
			expected: "#tag1 #tag2",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := formatTags(tt.tags)
			if result != tt.expected {
				t.Errorf("Expected '%s', got '%s'", tt.expected, result)
			}
		})
	}
}
