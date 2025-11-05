#!/bin/bash

# 演示数据转换过程
cat << 'DATA'
=== 输入数据样本 ===
{
  "url": "https://pan.quark.cn/s/f4b288b525a0",
  "password": "",
  "note": "鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)",
  "datetime": "2022-12-14T22:09:47Z",
  "source": "plugin:susu"
}

=== 数据流转过程 ===
1. datetime解析: "2022-12-14T22:09:47Z" -> "2022-12-14T22:09:47" (ISO8601格式)
2. source提取: "plugin:susu"
3. note提取: "鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)"
4. url提取: "https://pan.quark.cn/s/f4b288b525a0"
5. 内容描述组合: 
   - title: "鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)"
   - content: (为空)
   - tags: (无标签)
   - link: "🔗 <a href=\"https://pan.quark.cn/s/f4b288b525a0\">https://pan.quark.cn/s/f4b288b525a0</a>"

=== 最终输出 ===
2022-12-14T22:09:47plugin:susu鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)  🔗 <a href="https://pan.quark.cn/s/f4b288b525a0">https://pan.quark.cn/s/f4b288b525a0</a>00000,:I

=== 字段说明 ===
列1 (时间):   2022-12-14T22:09:47
列2 (插件名):  plugin:susu
列3 (内容):    鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)  🔗 <a href="...">...</a>
列4 (消息ID):  00000,:I

字段之间用 TAB (\t) 分隔
DATA
