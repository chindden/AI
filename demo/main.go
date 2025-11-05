package main

import (
	"fmt"
	"time"

	"github.com/chindden/AI/model"
	"github.com/chindden/AI/service"
)

func main() {
	// 演示数据: 根据用户提供的数据构建PanSouResponse
	panResp := &model.PanSouResponse{
		Data: struct {
			Results []model.PanSouResult `json:"results"`
		}{
			Results: []model.PanSouResult{
				{
					Datetime: "2022-12-14T22:09:47Z",
					Content:  "",
					Tags:     []string{},
					Links: []model.PanSouLink{
						{URL: "https://pan.quark.cn/s/f4b288b525a0"},
					},
				},
			},
		},
		MergedByType: map[string][]model.PanSouMergedItem{
			"default": {
				{
					Note:   "鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)",
					Source: "plugin:susu",
					URL:    "https://pan.quark.cn/s/f4b288b525a0",
				},
			},
		},
	}

	// 转换
	result := service.ConvertPanSouToTGSou(panResp)

	// 输出
	fmt.Println("=== 转换演示 ===\n")
	fmt.Println("输入数据:")
	fmt.Println("  URL: https://pan.quark.cn/s/f4b288b525a0")
	fmt.Println("  Note: 鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025)")
	fmt.Println("  DateTime: 2022-12-14T22:09:47Z")
	fmt.Println("  Source: plugin:susu")
	fmt.Println()
	fmt.Println("转换后的输出:")
	fmt.Println(result)
	fmt.Println()
	fmt.Println("=== 字段解析 ===")
	fmt.Println("列1 (时间):   2022-12-14T22:09:47")
	fmt.Println("列2 (插件):   plugin:susu")
	fmt.Println("列3 (内容):   鏃╅棰曠爺 1-4瀛� The Morning Show聽(2019-2025) 🔗 <a href=\"...\">...</a>")
	fmt.Println("列4 (消息ID): 00000,:I")

	// 多项演示
	fmt.Println("\n=== 多项转换演示 ===\n")

	multiResp := &model.PanSouResponse{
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
			"oyrobin": {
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

	multiResult := service.ConvertPanSouToTGSou(multiResp)
	fmt.Println("多项转换结果:")
	fmt.Println(multiResult)
}
