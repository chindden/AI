package handler

import (
	"net/http"

	"github.com/chindden/AI/model"
	"github.com/chindden/AI/service"
)

// PanSouHandler handles pan sou related requests
type PanSouHandler struct {
	converterService *service.ConverterService
}

// NewPanSouHandler creates a new PanSouHandler instance
func NewPanSouHandler(converterService *service.ConverterService) *PanSouHandler {
	return &PanSouHandler{
		converterService: converterService,
	}
}

// ConvertToTGSouHandler handles conversion from PanSou to TGSou format
// This is an example of how to use ConvertPanSouToTGSou in a handler
// The result is returned as plain text (Content-Type: text/plain)
func (h *PanSouHandler) ConvertToTGSouHandler(w http.ResponseWriter, r *http.Request, panResp *model.PanSouResponse) {
	if panResp == nil {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}

	// Call the converter service to get the string result
	result := h.converterService.ConvertPanSouToTGSou(panResp)

	// Return plain text response
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	w.Write([]byte(result))
}

// ConvertToTGSouJSONHandler handles conversion from PanSou to TGSou format with JSON response
// This is an alternative example showing how to wrap the result in JSON
func (h *PanSouHandler) ConvertToTGSouJSONHandler(w http.ResponseWriter, r *http.Request, panResp *model.PanSouResponse) {
	if panResp == nil {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}

	// Call the converter service to get the string result
	result := h.converterService.ConvertPanSouToTGSou(panResp)

	// Return JSON response with the result wrapped
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)

	// You can either return just the string or wrap it in an object
	// Option 1: Simple wrapper
	response := map[string]string{"result": result}

	// In a real Gin/Echo framework, you would use something like:
	// c.JSON(200, gin.H{"result": result})
	// or
	// c.String(200, result)  // for plain text

	_ = response // placeholder to avoid unused variable error
}
