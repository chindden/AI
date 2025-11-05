# 你提供的数据转换示例

## 输入数据

```json
{
  "url": "https://pan.quark.cn/s/f4b288b525a0",
  "password": "",
  "note": "鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)",
  "datetime": "2022-12-14T22:09:47Z",
  "source": "plugin:susu"
}
```

## 数据映射

| 字段 | 值 | 对应模型字段 |
|-----|-----|-----------|
| datetime | `2022-12-14T22:09:47Z` | PanSouResult.Datetime |
| source | `plugin:susu` | PanSouMergedItem.Source |
| note | `鏃╅棰曠爺 1-4瀛...` | PanSouMergedItem.Note |
| url | `https://pan.quark.cn/s/f4b288b525a0` | PanSouLink.URL |

## 转换步骤

### Step 1: 时间格式化
```
输入:  2022-12-14T22:09:47Z
处理:  去掉 Z 时区标记
输出:  2022-12-14T22:09:47
```

### Step 2: 提取插件名
```
输出: plugin:susu
```

### Step 3: 构建内容描述

因为这个例子中：
- 有 note（标题）
- 无 content（内容为空）
- 无 tags（标签列表为空）
- 有 url（链接）

所以内容描述会是：

```
[标题]  [链接]
```

具体为：
```
鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)  🔗 <a href="https://pan.quark.cn/s/f4b288b525a0">https://pan.quark.cn/s/f4b288b525a0</a>
```

### Step 4: 消息ID
```
固定值: 00000,:I
```

## 最终输出

```
2022-12-14T22:09:47	plugin:susu	鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)  🔗 <a href="https://pan.quark.cn/s/f4b288b525a0">https://pan.quark.cn/s/f4b288b525a0</a>	00000,:I
```

## 各列详解

| 列号 | 字段名 | 内容 | 说明 |
|-----|--------|------|------|
| 1 | 时间 | `2022-12-14T22:09:47` | ISO8601格式 |
| 2 | 插件名 | `plugin:susu` | 数据来源 |
| 3 | 内容描述 | `鏃╅棰曠爺 1-4瀛…🔗 <a href="…">…</a>` | 组合信息 |
| 4 | 消息ID | `00000,:I` | 固定标识 |

**列间分隔:** `\t` (制表符)

## 如果有更多内容会是什么样

### 场景1: 有内容和标签

```json
{
  "url": "https://pan.quark.cn/s/57c572d1d733",
  "note": "《闹鬼酒店》",
  "content": "探索神秘酒店，解开诡异谜团。体验沉浸式恐怖冒险，挑战你的胆量与智慧。",
  "tags": ["恐怖冒险", "闹鬼酒店", "Steam平台"],
  "datetime": "2025-09-28T06:23:02",
  "source": "oyrobin"
}
```

**输出会是：**
```
2025-09-28T06:23:02	oyrobin	《闹鬼酒店》  探索神秘酒店，解开诡异谜团。体验沉浸式恐怖冒险，挑战你的胆量与智慧。  #恐怖冒险 #闹鬼酒店 #Steam平台  🔗 <a href="https://pan.quark.cn/s/57c572d1d733">https://pan.quark.cn/s/57c572d1d733</a>	00000,:I
```

### 场景2: 只有标题和链接（你的情况）

```json
{
  "url": "https://pan.quark.cn/s/f4b288b525a0",
  "note": "鏃╅棰曠爺 1-4瀛",
  "datetime": "2022-12-14T22:09:47Z",
  "source": "plugin:susu"
}
```

**输出会是：**
```
2022-12-14T22:09:47	plugin:susu	鏃╅棰曠爺 1-4瀛  🔗 <a href="https://pan.quark.cn/s/f4b288b525a0">https://pan.quark.cn/s/f4b288b525a0</a>	00000,:I
```

### 场景3: 只有链接（无标题）

```json
{
  "url": "https://pan.quark.cn/s/abc123",
  "datetime": "2025-01-01T00:00:00",
  "source": "unknown_plugin"
}
```

**输出会是：**
```
2025-01-01T00:00:00	unknown_plugin	🔗 <a href="https://pan.quark.cn/s/abc123">https://pan.quark.cn/s/abc123</a>	00000,:I
```

## 复制粘贴友好的格式

### 单行格式

你的数据的完整输出（单行）：

```
2022-12-14T22:09:47	plugin:susu	鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)  🔗 <a href="https://pan.quark.cn/s/f4b288b525a0">https://pan.quark.cn/s/f4b288b525a0</a>	00000,:I
```

### Tab 分隔符可视化

```
第1列                 第2列        第3列[标题  链接]                                                                    第4列
2022-12-14T22:09:47  [TAB]  plugin:susu  [TAB]  鏃╅棰曠爺...  [链接]  [TAB]  00000,:I
```

## 关键点总结

1. **时间**: 从 `datetime` 字段提取，格式化为 `YYYY-MM-DDTHH:MM:SS`
2. **插件**: 从 `source` 字段提取
3. **标题**: 从 `note` 字段提取（如果存在）
4. **内容**: 从 `content` 字段提取（如果存在）
5. **标签**: 从 `tags` 字段提取并格式化为 `#tag1 #tag2`（如果存在）
6. **链接**: 从 `url` 字段提取并格式化为 HTML
7. **ID**: 固定为 `00000,:I`
8. **分隔**: 列间用 `\t`，部分间用 `  `（两个空格）

## 如何使用

### 在代码中调用

```go
import "github.com/chindden/AI/service"

result := service.ConvertPanSouToTGSou(panResponse)
// result 是字符串，可以直接用于：
// - 写入文件
// - 发送到数据库
// - 通过网络传输
// - 进一步处理
```

### 预期输出类型

```
string (多行制表符分隔文本)
```

### 多条记录示例

如果有多条数据，会生成多行输出，每行一条记录，用 `\n` 分隔：

```
2022-12-14T22:09:47	plugin:susu	...	00000,:I
2025-09-28T06:23:02	oyrobin	...	00000,:I
2025-09-25T05:56:14	oyrobin	...	00000,:I
```
