package service

import (
	"github.com/chindden/AI/model"
)

// ConverterService provides conversion services between different formats
type ConverterService struct{}

// NewConverterService creates a new ConverterService instance
func NewConverterService() *ConverterService {
	return &ConverterService{}
}

// ConvertPanSouToTGSou converts PanSou response to TGSou output format
// Output format: tab-separated multi-line text, each line contains:
// 时间\t插件名\t内容描述\t00000,:I
func (s *ConverterService) ConvertPanSouToTGSou(panResp *model.PanSouResponse) string {
	return ConvertPanSouToTGSou(panResp)
}
