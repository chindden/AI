# 数据转换演示和文档

本目录包含 `ConvertPanSouToTGSou` 函数的完整演示和文档。

## 📋 文档索引

### 快速查看

1. **[YOUR_DATA_EXAMPLE.md](YOUR_DATA_EXAMPLE.md)** ⭐ **从这里开始！**
   - 展示你提供的具体数据如何转换
   - 包含多个场景示例
   - 易于理解的步骤分解

2. **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)**
   - 快速参考指南
   - 字段对应关系表
   - 常用示例

3. **[CONVERSION_EXAMPLE.txt](CONVERSION_EXAMPLE.txt)**
   - 可视化的转换过程演示
   - ASCII艺术风格的字段分隔符展示

### 详细文档

4. **[IMPLEMENTATION.md](IMPLEMENTATION.md)**
   - 实现概述
   - 代码结构说明
   - 特性列表

5. **[HOW_IT_WORKS.md](HOW_IT_WORKS.md)**
   - 详细的工作原理
   - 流程图式的说明
   - 函数逻辑解析

6. **[DEMO_OUTPUT.md](DEMO_OUTPUT.md)**
   - 完整的转换示例
   - 表格式的数据映射
   - 多场景演示

## 🎯 核心概念

### 输入
一个 `PanSouResponse` 结构体，包含：
- 搜索结果列表 (`Data.Results`)
- 合并项字典 (`MergedByType`)

### 输出
一个多行字符串，每行包含四个制表符分隔的字段：

```
时间[TAB]插件名[TAB]内容描述[TAB]消息ID
```

### 示例输入

```json
{
  "url": "https://pan.quark.cn/s/f4b288b525a0",
  "note": "鏃╅棰曠爺 1-4瀛",
  "datetime": "2022-12-14T22:09:47Z",
  "source": "plugin:susu"
}
```

### 示例输出

```
2022-12-14T22:09:47	plugin:susu	鏃╅棰曠爺 1-4瀛  🔗 <a href="https://pan.quark.cn/s/f4b288b525a0">https://pan.quark.cn/s/f4b288b525a0</a>	00000,:I
```

## 📁 目录结构

```
/home/engine/project/
├── model/
│   └── pan_sou.go              # 数据模型定义
├── service/
│   ├── pan_sou_converter.go    # 转换函数实现
│   └── pan_sou_converter_test.go  # 单元测试
├── demo/
│   ├── main.go                 # 演示程序
│   ├── example_input.json      # 示例输入
│   └── example_output.txt      # 示例输出
├── go.mod                       # Go模块定义
├── .gitignore                   # Git忽略文件
└── [文档文件]                  # 各种文档
```

## 🔄 转换流程

### 简化版流程

```
输入PanSouResponse
    ↓
遍历每个PanSouResult
    ↓
对每个Link找到对应的MergedItem
    ↓
组合数据字段
    ↓
生成制表符分隔的输出
    ↓
输出字符串
```

### 详细版流程

1. **时间格式化** - 将各种时间格式统一为 ISO8601
2. **URL匹配** - 根据URL查找对应的MergedItem获取插件名和标题
3. **内容组合** - 合并标题、内容、标签、链接成单一字符串
4. **行生成** - 生成单行的制表符分隔格式
5. **多行连接** - 将所有行用换行符连接

## 📊 字段详解

### 第1列：时间
- 来源：`PanSouResult.Datetime`
- 格式：`YYYY-MM-DDTHH:MM:SS`
- 例如：`2022-12-14T22:09:47`

### 第2列：插件名
- 来源：`PanSouMergedItem.Source`
- 备注：如果找不到匹配项，使用 `"unknown"`
- 例如：`plugin:susu`、`oyrobin`

### 第3列：内容描述
- 组合来源：
  1. `PanSouMergedItem.Note`（标题）
  2. `PanSouResult.Content`（内容）
  3. `PanSouResult.Tags`（格式化为 `#tag1 #tag2`）
  4. `PanSouLink.URL`（格式化为 HTML 链接）
- 各部分用 `"  "` (两个空格) 连接
- 空部分会被跳过

### 第4列：消息ID
- 固定值：`00000,:I`
- 用途：标记消息类型

## 🛠️ 使用方法

### 基础使用

```go
package main

import (
    "fmt"
    "github.com/chindden/AI/service"
    "github.com/chindden/AI/model"
)

func main() {
    // 构建PanSouResponse
    panResp := &model.PanSouResponse{
        // ... 填充数据
    }
    
    // 调用转换函数
    result := service.ConvertPanSouToTGSou(panResp)
    
    // 使用结果
    fmt.Println(result)
}
```

### 输出示例

```
2025-09-28T06:23:02	oyrobin	《闹鬼酒店》  探索神秘酒店...  #恐怖冒险 #闹鬼酒店 #Steam平台  🔗 <a href="...">...</a>	00000,:I
2025-09-25T05:56:14	oyrobin	名称：闹鬼酒店  一位独自抚养...  #酒店有鬼 #动画 #喜剧 #美剧  🔗 <a href="...">...</a>	00000,:I
```

## 🔍 常见问题

### Q: 为什么内容描述用两个空格分隔？
A: 这样可以区分字段分隔（制表符）和内容内部分隔（两个空格），便于解析。

### Q: 如果找不到对应的MergedItem怎么办？
A: 插件名会被设为 `"unknown"`，其他字段正常处理。

### Q: 最多支持多少条记录？
A: 最多支持 1000 条链接（`maxLinks = 1000`）。

### Q: 支持哪些时间格式？
A: 
- `2022-12-14T22:09:47Z`（带Z时区）
- `2022-12-14T22:09:47`（不带时区）
- `2022-12-14 22:09:47`（空格分隔）

### Q: 标签怎么格式化？
A: 数组 `["tag1", "tag2"]` 会变成 `#tag1 #tag2`

### Q: 链接怎么格式化？
A: URL会被包装成HTML：`🔗 <a href="url">url</a>`

## 📝 文档阅读顺序

**推荐按此顺序阅读：**

1. 🌟 **YOUR_DATA_EXAMPLE.md** - 了解你的数据会怎样转换
2. 📖 **QUICK_REFERENCE.md** - 快速参考字段映射
3. 🎨 **CONVERSION_EXAMPLE.txt** - 可视化演示
4. 📚 **HOW_IT_WORKS.md** - 深入理解工作原理
5. 🔧 **IMPLEMENTATION.md** - 了解代码实现

## ✅ 验收标准

实现满足以下条件：

- ✓ 输出为纯文本字符串
- ✓ 字段用制表符（`\t`）分隔
- ✓ 时间格式为 ISO8601
- ✓ 内容描述包含标题、描述、标签、链接等完整信息
- ✓ 最后一列固定为 "00000,:I"
- ✓ 保留原有的数量限制和清理逻辑
- ✓ 多个资源用换行符（`\n`）连接

## 📞 技术细节

### 时间解析

函数支持多种时间格式的自动识别和统一转换。

### URL匹配

通过URL规范化来匹配PanSouResult中的Links和MergedByType中的项。

### 内容分隔

- 列间：`\t` (制表符)
- 行间：`\n` (换行符)
- 内容部分间：`  ` (两个空格)

### 性能

- 时间复杂度：O(n × m)，其中n为结果数，m为MergedItem数
- 空间复杂度：O(k)，其中k为输出字符串长度
- 限制：最多处理1000个链接

---

**更新时间**: 2025年11月
**版本**: 1.0
