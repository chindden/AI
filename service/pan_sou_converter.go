package service

import (
    "fmt"
    "strings"

    "github.com/chindden/AI/model"
)

const maxLinks = 1000
const messageID = "00000,:I"

// ConvertPanSouToTGSou converts PanSou response to TGSou output format
// Output format: tab-separated multi-line text, each line contains:
// 时间\t插件名\t内容描述\t00000,:I
func ConvertPanSouToTGSou(panResp *model.PanSouResponse) string {
    if panResp == nil || panResp.Data.Results == nil {
        return ""
    }

    var lines []string
    processedCount := 0

    // Iterate through all PanSouResult items
    for _, result := range panResp.Data.Results {
        if processedCount >= maxLinks {
            break
        }

        // Parse datetime and format as ISO8601
        parsedTime, err := result.ParseDatetime()
        if err != nil {
            continue
        }
        timeStr := parsedTime.Format("2006-01-02T15:04:05")

        // For each link in the result, find corresponding merged item
        for _, link := range result.Links {
            if processedCount >= maxLinks {
                break
            }

            // Find corresponding merged item by URL
            var mergedItem *model.PanSouMergedItem
            pluginName := "unknown"

            // Search through merged items to find matching URL
            for _, mergedItems := range panResp.MergedByType {
                for i := range mergedItems {
                    if normalizeURL(mergedItems[i].URL) == normalizeURL(link.URL) {
                        pluginName = mergedItems[i].Source
                        mergedItem = &mergedItems[i]
                        break
                    }
                }
                if mergedItem != nil {
                    break
                }
            }

            // Build content description
            var title string
            if mergedItem != nil {
                title = mergedItem.Note
            }
            contentDesc := buildContentDescription(title, result.Content, result.Tags, link.URL)

            // Create line with all fields
            line := fmt.Sprintf("%s\t%s\t%s\t%s", timeStr, pluginName, contentDesc, messageID)
            lines = append(lines, line)
            processedCount++
        }
    }

    return strings.Join(lines, "\n")
}

// buildContentDescription combines all content information into a single description
func buildContentDescription(title, content string, tags []string, url string) string {
    var parts []string

    if title != "" {
        parts = append(parts, title)
    }

    if content != "" {
        parts = append(parts, content)
    }

    if len(tags) > 0 {
        formattedTags := formatTags(tags)
        if formattedTags != "" {
            parts = append(parts, formattedTags)
        }
    }

    if url != "" {
        htmlLink := fmt.Sprintf("🔗 <a href=\"%s\">%s</a>", url, url)
        parts = append(parts, htmlLink)
    }

    return strings.Join(parts, "  ")
}

// normalizeURL normalizes URL for comparison
func normalizeURL(url string) string {
    return strings.TrimSpace(url)
}

// formatTags formats tags array as #tag1 #tag2
func formatTags(tags []string) string {
    if len(tags) == 0 {
        return ""
    }

    var formatted []string
    for _, tag := range tags {
        if tag != "" {
            formatted = append(formatted, "#"+tag)
        }
    }
    return strings.Join(formatted, " ")
}
