package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/nevatal/cloud/internal/api/response"
	"github.com/nevatal/cloud/internal/usecase"
)

// AcademyStaffRequired allows administrators and active academy instructors.
// Instructors are scoped by the permission stored on their academy_instructors
// record; an empty permission accepts any active instructor.
func AcademyStaffRequired(academyUC *usecase.AcademyUsecase, permission string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if IsAdmin(c) {
			c.Next()
			return
		}
		userID := GetCurrentUserID(c)
		if academyUC == nil || !academyUC.CanManageAcademy(c.Request.Context(), userID, false, permission) {
			response.AbortError(c, http.StatusForbidden, "FORBIDDEN", "Academy administrator or instructor privileges required")
			return
		}
		c.Next()
	}
}
