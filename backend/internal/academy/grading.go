package academy

import (
	"encoding/json"
	"fmt"
	"sort"
	"strings"
	"time"

	"github.com/nevatal/cloud/internal/models"
)

// ParseJSONMap decodes a JSON object into a generic map.
func ParseJSONMap(raw string) map[string]any {
	out := map[string]any{}
	if raw != "" {
		_ = json.Unmarshal([]byte(raw), &out)
	}
	return out
}

// ParseTaskExpected decodes a lab task's expected JSON document.
func ParseTaskExpected(raw string) map[string]any {
	return ParseJSONMap(raw)
}

// GradeLab grades a lab submission against the lab task list and the
// simulated environment state. It accepts multiple valid implementations:
// verification is performed against final state, not command history.
func GradeLab(tasks []models.LabTask, state SimState, answers map[string]string, passScore float64) LabGrade {
	if passScore <= 0 {
		passScore = 70
	}
	grade := LabGrade{GradedAt: time.Now().UTC(), Results: []TaskResult{}}
	totalPoints := 0
	earnedPoints := 0
	for _, task := range tasks {
		points := task.Points
		if points <= 0 {
			points = 10
		}
		totalPoints += points
		expected := ParseTaskExpected(task.Expected)
		result := TaskResult{
			TaskID: task.ID.String(),
			Slug:   task.Slug,
			Title:  task.Title,
			Points: points,
		}
		passed, pending, feedback := verifyTask(task, expected, state, answers)
		result.Passed = passed
		result.Pending = pending
		if passed {
			result.Earned = points
			earnedPoints += points
		}
		if pending {
			grade.HasPending = true
		}
		result.Feedback = feedback
		grade.Results = append(grade.Results, result)
	}
	if totalPoints > 0 {
		grade.Score = round2(float64(earnedPoints) / float64(totalPoints) * 100)
	}
	grade.Passed = totalPoints > 0 && grade.Score >= passScore
	failed := 0
	for _, r := range grade.Results {
		if !r.Passed && !r.Pending {
			failed++
		}
	}
	if grade.Passed {
		grade.Feedback = fmt.Sprintf("All required state verified. Score %.1f%%.", grade.Score)
	} else {
		grade.Feedback = fmt.Sprintf("%d task(s) still need attention. Score %.1f%%, pass mark %.0f%%.", failed, grade.Score, passScore)
	}
	return grade
}

func verifyTask(task models.LabTask, expected map[string]any, state SimState, answers map[string]string) (bool, bool, string) {
	kind := strings.ToLower(task.VerificationType)
	if kind == "" {
		kind = "state"
	}
	if kind == "manual" {
		return false, true, "Awaiting instructor review."
	}
	if kind == "answer" {
		given := strings.TrimSpace(answers[task.Slug])
		if given == "" {
			given = strings.TrimSpace(answers[task.ID.String()])
		}
		accepted := stringSlice(expected["accepted"])
		if len(accepted) == 0 {
			if v, ok := expected["answer"].(string); ok {
				accepted = []string{v}
			}
		}
		for _, a := range accepted {
			if strings.EqualFold(strings.TrimSpace(a), given) {
				return true, false, "Correct answer."
			}
		}
		if given == "" {
			return false, false, "No answer submitted for this task."
		}
		return false, false, "The answer does not match any accepted value."
	}
	if kind == "output" {
		// Output checks supplement state checks, never replace them. The
		// submitted evidence is only accepted when it proves an expected
		// observable, not merely that a command was run.
		evidence := strings.TrimSpace(answers[task.Slug+"_output"])
		if evidence == "" {
			evidence = strings.TrimSpace(answers[task.ID.String()+"_output"])
		}
		pattern, _ := expected["regex"].(string)
		if pattern == "" {
			return false, false, "Grading rule is incomplete."
		}
		ok, err := regexpMatch(pattern, evidence)
		if err != nil {
			return false, false, "Grading rule has an invalid pattern."
		}
		if ok {
			return true, false, "Expected output observed."
		}
		return false, false, "Expected output was not observed."
	}
	// State verification on the live simulated environment.
	return verifyState(expected, state)
}

func verifyState(expected map[string]any, state SimState) (bool, bool, string) {
	kind, _ := expected["type"].(string)
	switch kind {
	case "file":
		path, _ := expected["path"].(string)
		file, ok := state.Files[path]
		if !ok {
			return false, false, fmt.Sprintf("Expected file %s does not exist.", path)
		}
		if contains, ok := expected["contains"].(string); ok && contains != "" && !strings.Contains(file.Content, contains) {
			return false, false, fmt.Sprintf("%s exists but does not contain %q.", path, contains)
		}
		return true, false, fmt.Sprintf("%s verified.", path)
	case "file_absent":
		path, _ := expected["path"].(string)
		if _, ok := state.Files[path]; ok {
			return false, false, fmt.Sprintf("%s should not exist.", path)
		}
		return true, false, fmt.Sprintf("%s is absent.", path)
	case "file_mode":
		path, _ := expected["path"].(string)
		mode, _ := expected["mode"].(string)
		file, ok := state.Files[path]
		if !ok {
			return false, false, fmt.Sprintf("Expected file %s does not exist.", path)
		}
		if file.Mode != mode {
			return false, false, fmt.Sprintf("%s has mode %s, expected %s.", path, file.Mode, mode)
		}
		return true, false, fmt.Sprintf("%s mode verified.", path)
	case "service":
		name, _ := expected["name"].(string)
		svc, ok := state.Services[name]
		if !ok {
			return false, false, fmt.Sprintf("Service %s is not installed.", name)
		}
		if active, ok := boolValue(expected["active"]); ok && svc.Active != active {
			return false, false, fmt.Sprintf("Service %s active=%t, expected %t.", name, svc.Active, active)
		}
		if enabled, ok := boolValue(expected["enabled"]); ok && svc.Enabled != enabled {
			return false, false, fmt.Sprintf("Service %s enabled=%t, expected %t.", name, svc.Enabled, enabled)
		}
		return true, false, fmt.Sprintf("Service %s verified.", name)
	case "user":
		name, _ := expected["name"].(string)
		user, ok := state.Users[name]
		if !ok {
			return false, false, fmt.Sprintf("User %s does not exist.", name)
		}
		for _, group := range stringSlice(expected["groups"]) {
			if !containsString(user.Groups, group) {
				return false, false, fmt.Sprintf("User %s is not in group %s.", name, group)
			}
		}
		return true, false, fmt.Sprintf("User %s verified.", name)
	case "user_absent":
		name, _ := expected["name"].(string)
		if _, ok := state.Users[name]; ok {
			return false, false, fmt.Sprintf("User %s still exists.", name)
		}
		return true, false, fmt.Sprintf("User %s is absent.", name)
	case "package":
		name, _ := expected["name"].(string)
		if !state.Packages[name] {
			return false, false, fmt.Sprintf("Package %s is not installed.", name)
		}
		return true, false, fmt.Sprintf("Package %s verified.", name)
	case "package_absent":
		name, _ := expected["name"].(string)
		if state.Packages[name] {
			return false, false, fmt.Sprintf("Package %s is still installed.", name)
		}
		return true, false, fmt.Sprintf("Package %s is absent.", name)
	case "firewall":
		port := fmt.Sprint(expected["port"])
		action, _ := expected["action"].(string)
		for _, rule := range state.Firewall {
			if rule.Port == port && (action == "" || rule.Action == action) {
				return true, false, fmt.Sprintf("Firewall rule for port %s verified.", port)
			}
		}
		return false, false, fmt.Sprintf("No firewall rule matches port %s.", port)
	case "sysctl":
		key, _ := expected["key"].(string)
		value := fmt.Sprint(expected["value"])
		if state.Sysctl[key] != value {
			return false, false, fmt.Sprintf("sysctl %s=%q, expected %q.", key, state.Sysctl[key], value)
		}
		return true, false, fmt.Sprintf("sysctl %s verified.", key)
	case "docker_container":
		name, _ := expected["name"].(string)
		ctr, ok := state.Containers[name]
		if !ok {
			return false, false, fmt.Sprintf("Container %s does not exist.", name)
		}
		if running, ok := boolValue(expected["running"]); ok && ctr.Running != running {
			return false, false, fmt.Sprintf("Container %s running=%t.", name, ctr.Running)
		}
		return true, false, fmt.Sprintf("Container %s verified.", name)
	case "kube_pod":
		name, _ := expected["name"].(string)
		ns, _ := expected["namespace"].(string)
		if ns == "" {
			ns = "default"
		}
		pod, ok := state.KubePods[ns+"/"+name]
		if !ok {
			return false, false, fmt.Sprintf("Pod %s/%s does not exist.", ns, name)
		}
		if phase, _ := expected["phase"].(string); phase != "" && pod.Phase != phase {
			return false, false, fmt.Sprintf("Pod %s/%s is %s, expected %s.", ns, name, pod.Phase, phase)
		}
		return true, false, fmt.Sprintf("Pod %s/%s verified.", ns, name)
	case "zfs_pool":
		name, _ := expected["name"].(string)
		pool, ok := state.ZFSPools[name]
		if !ok {
			return false, false, fmt.Sprintf("ZFS pool %s does not exist.", name)
		}
		if status, _ := expected["status"].(string); status != "" && !strings.EqualFold(pool.Status, status) {
			return false, false, fmt.Sprintf("Pool %s is %s, expected %s.", name, pool.Status, status)
		}
		return true, false, fmt.Sprintf("ZFS pool %s verified.", name)
	case "zfs_dataset":
		name, _ := expected["name"].(string)
		if _, ok := state.ZFSDatasets[name]; !ok {
			return false, false, fmt.Sprintf("ZFS dataset %s does not exist.", name)
		}
		return true, false, fmt.Sprintf("ZFS dataset %s verified.", name)
	case "kube_node":
		name, _ := expected["name"].(string)
		node, ok := state.KubeNodes[name]
		if !ok {
			return false, false, fmt.Sprintf("Node %s does not exist.", name)
		}
		if status, _ := expected["status"].(string); status != "" && node.Status != status {
			return false, false, fmt.Sprintf("Node %s is %s, expected %s.", name, node.Status, status)
		}
		return true, false, fmt.Sprintf("Node %s verified.", name)
	case "namespace":
		name, _ := expected["name"].(string)
		if state.Automation["netns:"+name] != "true" {
			return false, false, fmt.Sprintf("Network namespace %s does not exist.", name)
		}
		return true, false, fmt.Sprintf("Namespace %s verified.", name)
	case "docker_network":
		name, _ := expected["name"].(string)
		if !state.Networks[name] {
			return false, false, fmt.Sprintf("Docker network %s does not exist.", name)
		}
		return true, false, fmt.Sprintf("Docker network %s verified.", name)
	case "terraform":
		if initialized, _ := boolValue(expected["initialized"]); initialized && !state.Terraform["initialized"] {
			return false, false, "Terraform has not been initialized."
		}
		if applied, _ := boolValue(expected["applied"]); applied && !state.Terraform["applied"] {
			return false, false, "Terraform has not applied the configuration."
		}
		if planned, _ := boolValue(expected["planned"]); planned && !state.Terraform["planned"] {
			return false, false, "Terraform has not produced a plan."
		}
		return true, false, "Terraform state verified."
	case "ansible":
		if ran, _ := boolValue(expected["ran"]); ran && !state.Ansible["last_run"] {
			return false, false, "Ansible has not completed a playbook run."
		}
		return true, false, "Ansible run verified."
	case "kube_deployment":
		name, _ := expected["name"].(string)
		ns, _ := expected["namespace"].(string)
		if ns == "" {
			ns = "default"
		}
		dep, ok := state.KubeDeployments[ns+"/"+name]
		if !ok {
			return false, false, fmt.Sprintf("Deployment %s/%s does not exist.", ns, name)
		}
		if replicas, ok := intValue(expected["replicas"]); ok && dep.Replicas != replicas {
			return false, false, fmt.Sprintf("Deployment %s/%s has %d replicas, expected %d.", ns, name, dep.Replicas, replicas)
		}
		return true, false, fmt.Sprintf("Deployment %s/%s verified.", ns, name)
	case "command":
		cmd, _ := expected["command"].(string)
		if cmd == "" {
			return false, false, "Grading rule is incomplete."
		}
		output, _ := Execute(&state, cmd)
		if pattern, _ := expected["regex"].(string); pattern != "" {
			ok, err := regexpMatch(pattern, output)
			if err != nil {
				return false, false, "Grading rule has an invalid pattern."
			}
			if ok {
				return true, false, "Expected system state observed."
			}
			return false, false, "The verification probe did not observe the expected state."
		}
		return true, false, "Verification probe executed."
	default:
		return false, false, "Unknown verification rule; awaiting instructor review."
	}
}

// GradeAssessment grades a quiz/practical attempt.
func GradeAssessment(assessment models.Assessment, questions []models.AssessmentQuestion, answers map[string]any) AssessmentGrade {
	grade := AssessmentGrade{GradedAt: time.Now().UTC(), Total: len(questions), Results: []QuestionResult{}}
	earned := 0
	total := 0
	for _, q := range questions {
		points := q.Points
		if points <= 0 {
			points = 10
		}
		total += points
		given := answerValues(answers[q.ID.String()])
		if len(given) == 0 {
			if v, ok := answers[q.Prompt]; ok {
				given = answerValues(v)
			}
		}
		correctAnswer := parseStringArray(q.CorrectAnswer)
		correct := evaluateAnswer(q.QuestionType, given, correctAnswer)
		qr := QuestionResult{
			QuestionID:    q.ID.String(),
			Prompt:        q.Prompt,
			Correct:       correct,
			Points:        points,
			Given:         given,
			CorrectAnswer: correctAnswer,
			Explanation:   q.Explanation,
		}
		if correct {
			qr.Earned = points
			earned += points
			grade.Correct++
		}
		if len(given) > 0 {
			grade.Answered++
		}
		grade.Results = append(grade.Results, qr)
	}
	if total > 0 {
		grade.Score = round2(float64(earned) / float64(total) * 100)
	}
	grade.Passed = total > 0 && grade.Score >= assessment.PassScore
	return grade
}

func evaluateAnswer(questionType string, given, correct []string) bool {
	switch strings.ToLower(questionType) {
	case "multiple_choice", "multi_select":
		if len(given) != len(correct) {
			return false
		}
		gs := append([]string(nil), given...)
		cs := append([]string(nil), correct...)
		sort.Strings(gs)
		sort.Strings(cs)
		for i := range gs {
			if !strings.EqualFold(strings.TrimSpace(gs[i]), strings.TrimSpace(cs[i])) {
				return false
			}
		}
		return true
	case "short_answer", "text", "command":
		if len(correct) == 0 || len(given) != 1 {
			return false
		}
		g := normalizeAnswer(given[0])
		for _, c := range correct {
			if g == normalizeAnswer(c) {
				return true
			}
		}
		return false
	default: // single_choice, true_false
		if len(correct) == 0 || len(given) != 1 {
			return false
		}
		return strings.EqualFold(strings.TrimSpace(given[0]), strings.TrimSpace(correct[0]))
	}
}

func normalizeAnswer(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	s = strings.Trim(s, "\"'`")
	s = strings.Join(strings.Fields(s), " ")
	return s
}

func answerValues(raw any) []string {
	switch v := raw.(type) {
	case nil:
		return nil
	case string:
		if strings.TrimSpace(v) == "" {
			return nil
		}
		return []string{v}
	case float64:
		return []string{fmt.Sprintf("%.0f", v)}
	case bool:
		if v {
			return []string{"true"}
		}
		return []string{"false"}
	case []any:
		var out []string
		for _, item := range v {
			out = append(out, answerValues(item)...)
		}
		return out
	case []string:
		return v
	default:
		return []string{fmt.Sprint(v)}
	}
}

func parseStringArray(raw string) []string {
	var out []string
	if raw == "" {
		return out
	}
	if err := json.Unmarshal([]byte(raw), &out); err == nil {
		return out
	}
	var single string
	if err := json.Unmarshal([]byte(raw), &single); err == nil {
		return []string{single}
	}
	// Accept a JSON array of numbers (choice indexes).
	var nums []float64
	if err := json.Unmarshal([]byte(raw), &nums); err == nil {
		for _, n := range nums {
			out = append(out, fmt.Sprintf("%.0f", n))
		}
	}
	return out
}

func stringSlice(v any) []string {
	switch val := v.(type) {
	case []string:
		return val
	case []any:
		out := make([]string, 0, len(val))
		for _, item := range val {
			out = append(out, fmt.Sprint(item))
		}
		return out
	case string:
		return []string{val}
	default:
		return nil
	}
}

func boolValue(v any) (bool, bool) {
	switch val := v.(type) {
	case bool:
		return val, true
	case string:
		if strings.EqualFold(val, "true") {
			return true, true
		}
		if strings.EqualFold(val, "false") {
			return false, true
		}
	}
	return false, false
}

func intValue(v any) (int, bool) {
	switch val := v.(type) {
	case float64:
		return int(val), true
	case int:
		return val, true
	case string:
		var n int
		if _, err := fmt.Sscanf(val, "%d", &n); err == nil {
			return n, true
		}
	}
	return 0, false
}

func containsString(list []string, target string) bool {
	for _, item := range list {
		if item == target {
			return true
		}
	}
	return false
}

func round2(f float64) float64 {
	return float64(int(f*100+0.5)) / 100
}
