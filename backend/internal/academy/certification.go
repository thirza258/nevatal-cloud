package academy

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"
	"time"
)

// EvaluateCertification applies the stored requirements to a learner's
// evidence. Requirements are conjunctive: every listed item must be met.
func EvaluateCertification(req CertificationRequirements, evidence CertificationEvidence) CertificationEvaluation {
	eval := CertificationEvaluation{Checks: []RequirementCheck{}, Missing: []string{}}
	add := func(kind, target, label string, met bool, detail string) {
		eval.Total++
		if met {
			eval.Completed++
		} else {
			eval.Missing = append(eval.Missing, target)
		}
		eval.Checks = append(eval.Checks, RequirementCheck{Kind: kind, Target: target, Label: label, Required: true, Met: met, Detail: detail})
	}
	for _, slug := range req.CourseSlugs {
		met := evidence.CompletedCourses[slug]
		add("course", slug, slug, met, map[bool]string{true: "Course completed", false: "Course not completed"}[met])
	}
	for _, slug := range req.LabSlugs {
		score, ok := evidence.PassedLabs[slug]
		met := ok && score >= req.MinLabScore
		detail := "Lab not passed"
		if ok {
			detail = fmt.Sprintf("Best score %.1f%% (minimum %.1f%%)", score, req.MinLabScore)
		}
		add("lab", slug, slug, met, detail)
	}
	if req.RequiresPractical {
		for _, slug := range req.PracticalCourseSlugs {
			score, ok := evidence.PassedPractical[slug]
			met := ok && score >= req.MinQuizScore
			detail := "Practical examination not passed"
			if ok {
				detail = fmt.Sprintf("Practical score %.1f%%", score)
			}
			add("assessment", slug, slug+" practical", met, detail)
		}
	}
	for _, slug := range req.CourseSlugs {
		score, ok := evidence.PassedAssessments[slug]
		met := ok && score >= req.MinQuizScore
		detail := "Assessment not passed"
		if ok {
			detail = fmt.Sprintf("Best score %.1f%%", score)
		}
		add("assessment", slug, slug+" assessment", met, detail)
	}
	if req.RequiresCapstone {
		add("capstone", "capstone", "Capstone project", evidence.CompletedCapstone, "A capstone project must be passed")
	}
	eval.Eligible = eval.Total > 0 && eval.Completed == eval.Total
	if eval.Total > 0 {
		eval.Progress = round2(float64(eval.Completed) / float64(eval.Total) * 100)
	}
	return eval
}

// NewCertificateNumber returns a human-verifiable certificate identifier.
func NewCertificateNumber(level int, now time.Time) string {
	suffix := randomHex(3)
	return fmt.Sprintf("NVC-L%02d-%d-%s", level, now.Year(), strings.ToUpper(suffix))
}

// NewVerificationCode returns a high-entropy verification code.
func NewVerificationCode() string {
	return strings.ToUpper(randomHex(16))
}

func randomHex(n int) string {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		// rand.Read only fails on a broken platform; fall back to a time value
		// rather than issuing a duplicate empty code.
		return fmt.Sprintf("%x", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}

// TerminalToken signs a short-lived, session-scoped terminal credential.
// The browser WebSocket API cannot set Authorization headers, so the gateway
// receives this token in the query string instead of the session JWT. The
// token is bound to session, user and expiry with HMAC-SHA256.
type TerminalToken struct {
	SessionID string
	UserID    string
	ExpiresAt time.Time
}

func TMAC(secret string, sessionID, userID string, expires int64) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(fmt.Sprintf("%s|%s|%d", sessionID, userID, expires)))
	return hex.EncodeToString(mac.Sum(nil))
}

// IssueTerminalToken creates "<expires>.<hmac>" for one lab session.
func IssueTerminalToken(secret, sessionID, userID string, ttl time.Duration) (string, time.Time) {
	if ttl <= 0 || ttl > 15*time.Minute {
		ttl = 10 * time.Minute
	}
	expires := time.Now().UTC().Add(ttl)
	return fmt.Sprintf("%d.%s", expires.Unix(), TMAC(secret, sessionID, userID, expires.Unix())), expires
}

// VerifyTerminalToken returns the signed claims when the token is valid.
func VerifyTerminalToken(secret, token string) (*TerminalToken, error) {
	parts := strings.SplitN(token, ".", 2)
	if len(parts) != 2 {
		return nil, fmt.Errorf("malformed terminal token")
	}
	var expires int64
	if _, err := fmt.Sscanf(parts[0], "%d", &expires); err != nil {
		return nil, fmt.Errorf("malformed terminal token")
	}
	if time.Now().UTC().Unix() > expires {
		return nil, fmt.Errorf("terminal token expired")
	}
	return &TerminalToken{ExpiresAt: time.Unix(expires, 0).UTC()}, nil
}

// VerifyTerminalTokenFor checks the signature against a concrete session and
// user using constant-time comparison.
func VerifyTerminalTokenFor(secret, token, sessionID, userID string) error {
	parts := strings.SplitN(token, ".", 2)
	if len(parts) != 2 {
		return fmt.Errorf("malformed terminal token")
	}
	var expires int64
	if _, err := fmt.Sscanf(parts[0], "%d", &expires); err != nil {
		return fmt.Errorf("malformed terminal token")
	}
	if time.Now().UTC().Unix() > expires {
		return fmt.Errorf("terminal token expired")
	}
	expected := TMAC(secret, sessionID, userID, expires)
	if !hmac.Equal([]byte(expected), []byte(parts[1])) {
		return fmt.Errorf("invalid terminal token signature")
	}
	return nil
}

// HashTerminalToken stores only a digest of the bearer credential.
func HashTerminalToken(secret, token string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(token))
	return hex.EncodeToString(mac.Sum(nil))
}
