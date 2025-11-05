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
Contains the core conversion logic:
- `ConvertPanSouToTGSou()`: Main conversion function that returns a string
  - Input: `*model.PanSouResponse`
  - Output: Multi-line tab-separated string
  - Each line format: `时间\t插件名\t内容描述\t00000,:I`

- `buildContentDescription()`: Combines title, content, tags, and link into a single description
- `formatTags()`: Converts tag array into `#tag1 #tag2` format
- `normalizeURL()`: Helper for URL comparison

### `/service/converter.go`
Contains the service wrapper:
- `ConverterService`: A service struct that provides conversion methods
- `ConverterService.ConvertPanSouToTGSou()`: Method that wraps the package-level conversion function
  - Returns: `string`
  - Usage: `converterService.ConvertPanSouToTGSou(panResp)`

### `/handler/pan_sou_handler.go`
Contains example handlers showing how to use the converter:
- `PanSouHandler`: HTTP handler for conversion endpoints
- `ConvertToTGSouHandler()`: Returns plain text response
- `ConvertToTGSouJSONHandler()`: Returns JSON-wrapped response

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

## Return Type

The function returns a **string** instead of a structured response object. This allows:
- Direct text processing and manipulation
- Easy copy-paste usage for downstream systems
- Flexibility in HTTP response format (can be returned as plain text or wrapped in JSON by handlers)

## Usage Examples

### Using the Service
```go
converterService := service.NewConverterService()
result := converterService.ConvertPanSouToTGSou(panResp)
// result is a string containing tab-separated data
```

### In HTTP Handlers
**Plain Text Response:**
```go
w.Header().Set("Content-Type", "text/plain; charset=utf-8")
w.Write([]byte(result))
```

**JSON Response:**
```go
c.JSON(200, gin.H{"result": result})
```

## Features

- Respects `maxLinks` limit (1000 items)
- Flexible datetime parsing supporting multiple formats
- URL normalization for matching merged items
- HTML-formatted links in content description
- Handles missing or incomplete data gracefully
- Service-based architecture for easy integration with handlers and controllers

## Testing

Tests are included in `service/pan_sou_converter_test.go` covering:
- Basic conversion with test data
- Nil and empty input handling
- Tag formatting with various inputs

## Migration Guide (Breaking Change)

### Old Code
```go
// Before: function returned *model.TGSouResponse
resp := service.ConvertPanSouToTGSou(panResp)
// resp was *model.TGSouResponse
```

### New Code
```go
// After: function returns string through ConverterService
converterService := service.NewConverterService()
result := converterService.ConvertPanSouToTGSou(panResp)
// result is a string

// In handlers:
// Option 1: Return plain text
c.String(200, result)

// Option 2: Wrap in JSON
c.JSON(200, gin.H{"result": result})

// Option 3: Custom response struct
c.JSON(200, model.TGSouResponse{Items: []interface{}{result}})
```

### Key Changes
1. Return type changed from `*model.TGSouResponse` to `string`
2. Use `ConverterService` wrapper for method-based calling
3. Handlers must decide how to format the response (plain text vs JSON vs wrapped)
