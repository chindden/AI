# ConvertPanSouToTGSou - 工作原理详解

## 概述

`ConvertPanSouToTGSou` 函数将 PanSou 搜索结果从结构化格式转换为制表符分隔的纯文本格式。

## 输入数据结构

### PanSouResponse

```go
type PanSouResponse struct {
    Data struct {
        Results []PanSouResult
    }
    MergedByType map[string][]PanSouMergedItem
}
```

### PanSouResult (搜索结果)

```go
type PanSouResult struct {
    Datetime string        // 例: "2022-12-14T22:09:47Z"
    Content  string        // 例: "探索神秘酒店..."
    Tags     []string      // 例: ["恐怖冒险", "闹鬼酒店"]
    Links    []PanSouLink  // 例: [{URL: "https://..."}]
}

type PanSouLink struct {
    URL string
}
```

### PanSouMergedItem (合并项)

```go
type PanSouMergedItem struct {
    Note   string  // 例: "《闹鬼酒店》"
    Source string  // 例: "oyrobin" 或 "plugin:susu"
    URL    string  // 例: "https://pan.quark.cn/s/..."
}
```

## 处理流程

### 第一步: 遍历所有搜索结果

```
for each PanSouResult in Data.Results:
    if processedCount >= 1000:
        break
```

### 第二步: 解析时间戳

```
datetime = ParseDatetime(result.Datetime)
// 支持多种格式，统一输出为: 2006-01-02T15:04:05

timeStr = datetime.Format("2006-01-02T15:04:05")
// 例: "2022-12-14T22:09:47Z" -> "2022-12-14T22:09:47"
```

### 第三步: 处理每个链接

```
for each link in result.Links:
    if processedCount >= 1000:
        break
```

### 第四步: 匹配 MergedItem

通过 URL 匹配找到对应的 `PanSouMergedItem`:

```
mergedItem = null
pluginName = "unknown"

for each itemList in MergedByType.values():
    for each item in itemList:
        if normalize(item.URL) == normalize(link.URL):
            pluginName = item.Source
            mergedItem = item
            break
```

### 第五步: 构建内容描述

组合多个字段成为单一的描述字符串：

```
contentDesc = ""

if mergedItem != null:
    add mergedItem.Note      // 例: "《闹鬼酒店》"

add result.Content           // 例: "探索神秘酒店..."

if result.Tags not empty:
    add formatTags(result.Tags)  // 例: "#恐怖冒险 #闹鬼酒店"

add formatLink(link.URL)     // 例: "🔗 <a href=\"...\">...</a>"

// 各部分用 "  " (两个空格) 连接
contentDesc = join(parts, "  ")
```

### 第六步: 格式化输出行

生成单行输出，四个字段用 TAB 分隔：

```
line = timeStr + "\t" + pluginName + "\t" + contentDesc + "\t" + "00000,:I"
```

### 第七步: 合并多行

所有生成的行用换行符连接：

```
result = join(allLines, "\n")
```

## 关键函数

### buildContentDescription()

组合标题、内容、标签、链接成单一字符串。

**输入:**
- `title: string` - 来自 MergedItem.Note
- `content: string` - 来自 PanSouResult.Content
- `tags: []string` - 来自 PanSouResult.Tags
- `url: string` - 来自 PanSouLink.URL

**输出:**
- `string` - 多部分组合的描述

**逻辑:**
1. 如果标题非空，加入描述
2. 如果内容非空，加入描述
3. 如果有标签，格式化后加入描述
4. 如果有URL，格式化为HTML链接后加入
5. 所有部分用 `"  "` (两个空格) 连接

### formatTags()

将标签数组转换为 `#tag1 #tag2` 格式。

**输入:** `tags: []string`
**输出:** `string` 如 `"#tag1 #tag2 #tag3"`

**逻辑:**
1. 遍历每个标签
2. 跳过空标签
3. 在每个标签前添加 `#`
4. 用空格连接

### normalizeURL()

规范化URL以便比较。

**输入:** `url: string`
**输出:** `string` - 去除首尾空格

## 具体示例

### 输入

```json
{
  "datetime": "2022-12-14T22:09:47Z",
  "content": "",
  "tags": [],
  "links": [{"url": "https://pan.quark.cn/s/f4b288b525a0"}],
  "merged": {
    "note": "鏃╅棰曠爺 1-4瀛",
    "source": "plugin:susu",
    "url": "https://pan.quark.cn/s/f4b288b525a0"
  }
}
```

### 处理过程

1. **时间:** `2022-12-14T22:09:47Z` → `2022-12-14T22:09:47`
2. **插件:** `plugin:susu`
3. **标题:** `鏃╅棰曠爺 1-4瀛`
4. **内容:** (空 - 跳过)
5. **标签:** (空 - 跳过)
6. **链接:** `🔗 <a href="https://pan.quark.cn/s/f4b288b525a0">https://pan.quark.cn/s/f4b288b525a0</a>`

### 输出

```
2022-12-14T22:09:47	plugin:susu	鏃╅棰曠爺 1-4瀛  🔗 <a href="https://pan.quark.cn/s/f4b288b525a0">https://pan.quark.cn/s/f4b288b525a0</a>	00000,:I
```

## 错误处理

### 时间解析失败
- **行为:** 该记录被跳过
- **原因:** 无法确定正确的时间戳

### 找不到 MergedItem
- **行为:** `pluginName` 设为 `"unknown"`
- **描述:** 仅包含 URL 链接

### 空输入
- **行为:** 返回空字符串
- **处理:** `nil` 检查和空切片检查

## 性能特性

- **时间复杂度:** O(n * m) 其中 n=结果数, m=MergedItem数
- **空间复杂度:** O(k) 其中 k=输出字符串长度
- **限制:** 最多处理 1000 个链接

## 字符编码

- 支持 UTF-8 编码
- 正确处理多字节字符（如中文）
- 正确处理特殊符号（如 emoji）

## 导出格式

### 字段分隔

| 分隔符 | 用途 | 表示 |
|-------|------|-----|
| `\t` | 列间分隔 | 制表符 |
| `\n` | 行间分隔 | 换行符 |
| `  ` | 内容部分间分隔 | 两个空格 |

### 数据表示

所有数据都是纯文本，便于：
- 通过管道传输
- 文件存储
- 数据库导入
- 简单文本处理
