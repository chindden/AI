# ConvertPanSouToTGSou Implementation

This implementation refactors the `ConvertPanSouToTGSou` function to convert PanSou search results into a tab-separated text output format suitable for TGSou.

## Structure

### `/model/pan_sou.go`
Contains the data models:
- `PanSouLink`: Represents a link within a result
- `PanSouResult`: Represents a single search result with datetime, content, tags, and links
- `PanSouMergedItem`: Represents merged information with title, source, and URL
- `PanSouResponse`: The main response structure containing results and merged items
- `TGSouResponse`: Legacy response format (kept for compatibility)

### `/service/pan_sou_converter.go`
Contains the conversion logic:
- `ConvertPanSouToTGSou()`: Main conversion function that returns a string
  - Input: `*model.PanSouResponse`
  - Output: Multi-line tab-separated string
  - Each line format: `时间\t插件名\t内容描述\t00000,:I`

- `buildContentDescription()`: Combines title, content, tags, and link into a single description
- `formatTags()`: Converts tag array into `#tag1 #tag2` format
- `normalizeURL()`: Helper for URL comparison

## Output Format

Each line contains four tab-separated fields:
1. **时间** (Time): ISO8601 formatted datetime from `PanSouResult.Datetime`
2. **插件名** (Plugin): Source plugin name from `PanSouMergedItem.Source`
3. **内容描述** (Content): Combined description with:
   - Title (`PanSouMergedItem.Note`)
   - Content description (`PanSouResult.Content`)
   - Formatted tags (`#tag1 #tag2`)
   - HTML link (`🔗 <a href="url">url</a>`)
4. **消息ID** (Message ID): Fixed value `00000,:I`

## Features

- Respects `maxLinks` limit (1000 items)
- Flexible datetime parsing supporting multiple formats
- URL normalization for matching merged items
- HTML-formatted links in content description
- Handles missing or incomplete data gracefully

## Testing

Tests are included in `service/pan_sou_converter_test.go` covering:
- Basic conversion with test data
- Nil and empty input handling
- Tag formatting with various inputs
