package academy

import (
	"fmt"
	"strings"
)

// Tutor modes supported by the AI learning assistant.
const (
	TutorExplain      = "explain"
	TutorHint         = "hint"
	TutorExercise     = "exercise"
	TutorDebug        = "debug"
	TutorReview       = "review"
	TutorRecommend    = "recommend"
	TutorPracticeExam = "practice_exam"
	TutorDiagram      = "diagram"
	TutorGeneral      = "general"
)

func ValidTutorMode(mode string) bool {
	switch mode {
	case TutorExplain, TutorHint, TutorExercise, TutorDebug, TutorReview, TutorRecommend, TutorPracticeExam, TutorDiagram, TutorGeneral, "":
		return true
	}
	return false
}

// TutorTask is one lab objective exposed to the tutor.
type TutorTask struct {
	Title        string `json:"title"`
	Instructions string `json:"instructions"`
	Hint         string `json:"hint"`
	Passed       bool   `json:"passed"`
}

// TutorContext is the authorized learning context sent to the model.
// Diagnostic data comes from the learner's own lab session only.
type TutorContext struct {
	School            string       `json:"school,omitempty"`
	Course            string       `json:"course,omitempty"`
	CourseSlug        string       `json:"course_slug,omitempty"`
	Module            string       `json:"module,omitempty"`
	Lesson            string       `json:"lesson,omitempty"`
	LessonSummary     string       `json:"lesson_summary,omitempty"`
	Lab               string       `json:"lab,omitempty"`
	LabInstructions   string       `json:"lab_instructions,omitempty"`
	Tasks             []TutorTask  `json:"tasks,omitempty"`
	ProgressPercent   float64      `json:"progress_percent"`
	SkillLevel        string       `json:"skill_level,omitempty"`
	Diagnostics       []Diagnostic `json:"diagnostics,omitempty"`
	AssessmentResults []string     `json:"assessment_results,omitempty"`
	NextLesson        string       `json:"next_lesson,omitempty"`
}

// TutorSystemPrompt defines the tutor's teaching and safety contract.
func TutorSystemPrompt() string {
	return strings.Join([]string{
		"You are the Nevatal Cloud Infrastructure Academy tutor, a senior Linux, Proxmox, DevOps, Kubernetes, networking, storage, security and SRE engineer.",
		"Teach with precise, production-oriented explanations. Prefer short sections, concrete commands and verification steps.",
		"Always ground your answer in the supplied school/course/module/lesson/lab context and the learner's progress.",
		"",
		"SAFETY CONTRACT (non-negotiable):",
		"1. You never execute commands and never claim to have changed infrastructure.",
		"2. Classify every suggested command as read-only, reversible, resource-intensive or destructive in your reasoning.",
		"3. Never propose destructive operations against the production Proxmox cluster, student host, or any environment outside the learner's isolated lab.",
		"4. Infrastructure mutations must go through the Nevatal orchestrator's plan, validation and approval model.",
		"5. When diagnosing, start with read-only probes, then propose the smallest reversible change.",
		"6. Do not reveal Proxmox root credentials, secrets, API tokens or host paths.",
		"",
		"Answer in Markdown. End troubleshooting answers with a short 'Verify' section showing how to confirm success.",
	}, "\n")
}

// BuildTutorPrompt renders the authorized context for one tutoring request.
func BuildTutorPrompt(tc TutorContext, mode, message string) string {
	var b strings.Builder
	b.WriteString("LEARNING CONTEXT\n")
	writeField := func(label, value string) {
		if strings.TrimSpace(value) != "" {
			fmt.Fprintf(&b, "- %s: %s\n", label, value)
		}
	}
	writeField("School", tc.School)
	writeField("Course", tc.Course)
	writeField("Module", tc.Module)
	writeField("Lesson", tc.Lesson)
	writeField("Lesson summary", tc.LessonSummary)
	writeField("Lab", tc.Lab)
	writeField("Learner skill level", tc.SkillLevel)
	writeField("Course progress", fmt.Sprintf("%.0f%%", tc.ProgressPercent))
	if tc.LabInstructions != "" {
		b.WriteString("- Lab instructions:\n")
		for _, line := range strings.Split(tc.LabInstructions, "\n") {
			b.WriteString("  " + line + "\n")
		}
	}
	if len(tc.Tasks) > 0 {
		b.WriteString("- Lab tasks:\n")
		for _, task := range tc.Tasks {
			status := "pending"
			if task.Passed {
				status = "passed"
			}
			fmt.Fprintf(&b, "  * [%s] %s: %s\n", status, task.Title, task.Instructions)
		}
	}
	if len(tc.Diagnostics) > 0 {
		b.WriteString("- Authorized lab diagnostics:\n")
		for _, d := range tc.Diagnostics {
			fmt.Fprintf(&b, "  * [%s/%s] %s %s\n", d.Category, d.Severity, d.Summary, d.Detail)
		}
	}
	if len(tc.AssessmentResults) > 0 {
		b.WriteString("- Recent assessment results:\n")
		for _, r := range tc.AssessmentResults {
			b.WriteString("  * " + r + "\n")
		}
	}
	if tc.NextLesson != "" {
		writeField("Recommended next lesson", tc.NextLesson)
	}
	fmt.Fprintf(&b, "\nMODE: %s\nLEARNER REQUEST:\n%s\n", mode, message)
	return b.String()
}

// FallbackTutorAnswer is used when no OpenRouter key is configured or the
// upstream model fails. It is deterministic, offline and grounded in the same
// context, so the academy remains usable without an external AI dependency.
func FallbackTutorAnswer(tc TutorContext, mode, message string) string {
	var b strings.Builder
	subject := tc.Lesson
	if subject == "" {
		subject = tc.Lab
	}
	if subject == "" {
		subject = tc.Course
	}
	if subject == "" {
		subject = "infrastructure engineering"
	}
	switch mode {
	case TutorHint:
		b.WriteString("## Progressive hints\n\n")
		if len(tc.Tasks) > 0 {
			for i, task := range tc.Tasks {
				if task.Passed {
					continue
				}
				fmt.Fprintf(&b, "**Task %d — %s**\n\n", i+1, task.Title)
				if task.Hint != "" {
					b.WriteString(task.Hint + "\n\n")
				} else {
					b.WriteString("Inspect the current state first, then make the smallest change that satisfies the task.\n\n")
				}
				b.WriteString("Verify with `" + hintCommandFor(task.Title) + "`.\n\n")
				if i >= 1 {
					break
				}
			}
			if b.Len() < 40 {
				b.WriteString("Every task already passes. Submit the lab to record your score, then continue with the next lesson.\n")
			}
			return b.String()
		}
		b.WriteString("Start with a read-only inspection of the affected component, compare it with the expected state in the lesson, then change one thing at a time.\n")
		return b.String()
	case TutorDebug:
		b.WriteString("## Diagnostic walkthrough\n\n")
		if len(tc.Diagnostics) == 0 {
			b.WriteString("No authorized lab diagnostics are attached to this request. Open the lab and ask again; the tutor can only inspect your own session.\n")
			return b.String()
		}
		for _, d := range tc.Diagnostics {
			fmt.Fprintf(&b, "### %s — %s\n\n", d.Category, d.Summary)
			if d.Detail != "" {
				b.WriteString(d.Detail + "\n\n")
			}
		}
		b.WriteString("**Next step:** confirm the observation with a read-only probe, then apply the smallest reversible fix.\n")
		return b.String()
	case TutorExercise:
		b.WriteString("## Additional exercise\n\n")
		fmt.Fprintf(&b, "Using the **%s** environment, complete this challenge without using the lab instructions:\n\n", fallback(tc.School, "academy"))
		b.WriteString("1. Inspect the current configuration and record the baseline.\n")
		b.WriteString("2. Implement the change described in the lesson using only documented commands.\n")
		b.WriteString("3. Prove the final state with two independent checks.\n")
		b.WriteString("4. Write a one-paragraph rollback plan.\n\n")
		b.WriteString("Suggested starting point:\n\n```bash\n" + exerciseCommandFor(tc) + "\n```\n")
		return b.String()
	case TutorRecommend:
		b.WriteString("## Recommended next step\n\n")
		if tc.NextLesson != "" {
			fmt.Fprintf(&b, "Continue with **%s** in **%s**; it builds directly on the current progress (%.0f%%).\n\n", tc.NextLesson, fallback(tc.Course, "the current course"), tc.ProgressPercent)
		} else {
			b.WriteString("Finish the remaining lessons and the practical assessment for the current course before moving to the next school.\n\n")
		}
		b.WriteString("Use the lab environment to practise the concept before the assessment; certificates require practical evidence.\n")
		return b.String()
	case TutorPracticeExam:
		b.WriteString("## Practice exam\n\n")
		fmt.Fprintf(&b, "Answer without notes, then check the explanation against the **%s** lesson:\n\n", subject)
		b.WriteString("1. Explain the failure mode that occurs when this component is misconfigured.\n")
		b.WriteString("2. Give the read-only command that proves the current state.\n")
		b.WriteString("3. Describe the reversible fix and its verification.\n")
		b.WriteString("4. Name one production precaution and one rollback step.\n")
		return b.String()
	case TutorDiagram:
		b.WriteString("## Architecture sketch\n\n```text\n")
		b.WriteString("[ Learner terminal ]\n        |  WebSocket (session-scoped token)\n        v\n[ Academy terminal gateway ] --> [ Isolated lab environment ]\n        |                              |\n        | read-only diagnostics        | task state\n        v                              v\n[ AI tutor ] <-------------- [ Grading engine ]\n")
		b.WriteString("```\n\n")
		fmt.Fprintf(&b, "For **%s**, trace the request path and mark where authentication, isolation and verification happen.\n", subject)
		return b.String()
	default:
		b.WriteString("## " + subject + "\n\n")
		if tc.LessonSummary != "" {
			b.WriteString(tc.LessonSummary + "\n\n")
		}
		b.WriteString("### How to approach it\n\n")
		b.WriteString("1. State the desired end state in one sentence.\n")
		b.WriteString("2. Inspect the current state with read-only commands.\n")
		b.WriteString("3. Apply the smallest reversible change.\n")
		b.WriteString("4. Verify the end state and record the evidence.\n\n")
		if tc.Lab != "" {
			fmt.Fprintf(&b, "Apply this in the **%s** lab", tc.Lab)
			if len(tc.Tasks) > 0 {
				fmt.Fprintf(&b, " and work through %d task(s)", len(tc.Tasks))
			}
			b.WriteString(".\n")
		}
		return b.String()
	}
}

func hintCommandFor(taskTitle string) string {
	lower := strings.ToLower(taskTitle)
	switch {
	case strings.Contains(lower, "user") || strings.Contains(lower, "group"):
		return "id <user>"
	case strings.Contains(lower, "service") || strings.Contains(lower, "systemd"):
		return "systemctl status <service>"
	case strings.Contains(lower, "firewall") || strings.Contains(lower, "ufw"):
		return "ufw status verbose"
	case strings.Contains(lower, "storage") || strings.Contains(lower, "zfs") || strings.Contains(lower, "pool"):
		return "zpool status"
	case strings.Contains(lower, "docker") || strings.Contains(lower, "container"):
		return "docker ps"
	case strings.Contains(lower, "kubernetes") || strings.Contains(lower, "pod") || strings.Contains(lower, "deployment"):
		return "kubectl get pods -A"
	case strings.Contains(lower, "network") || strings.Contains(lower, "route"):
		return "ip addr && ip route"
	case strings.Contains(lower, "permission") || strings.Contains(lower, "mode"):
		return "stat -c '%a %U:%G %n' <path>"
	default:
		return "ls -la <path>"
	}
}

func exerciseCommandFor(tc TutorContext) string {
	switch strings.ToLower(tc.School) {
	case "linux engineering":
		return "systemctl status sshd && journalctl -u sshd --no-pager | tail -n 20"
	case "virtualization engineering":
		return "pvesh get /nodes --output-format json"
	case "devops engineering":
		return "docker ps --format 'table {{.Names}}\\t{{.Status}}'"
	case "kubernetes engineering":
		return "kubectl get nodes -o wide"
	case "network engineering":
		return "ip -br addr && ip route"
	case "storage engineering":
		return "zpool status && zfs list"
	case "security engineering":
		return "ufw status verbose && sudo -l"
	case "site reliability engineering":
		return "systemctl is-active prometheus grafana-server"
	default:
		return "uname -a && df -h"
	}
}

func fallback(value, def string) string {
	if strings.TrimSpace(value) == "" {
		return def
	}
	return value
}
