package academy_test

import (
	"encoding/json"
	"testing"
	"time"

	"github.com/nevatal/cloud/internal/academy"
	"github.com/nevatal/cloud/internal/models"
)

func task(slug, kind, expected string) models.LabTask {
	return models.LabTask{Slug: slug, Title: slug, VerificationType: kind, Expected: expected, Points: 10}
}

func TestGradeLabState(t *testing.T) {
	state := academy.NewSimState("ubuntu")
	for _, line := range []string{
		"useradd -m -s /bin/bash -G sudo deploy",
		"apt install nginx",
		"ufw allow 22/tcp",
	} {
		if _, err := academy.Execute(&state, line); err != nil {
			t.Fatalf("execute %q: %v", line, err)
		}
	}
	tasks := []models.LabTask{
		task("user", "state", `{"type":"user","name":"deploy","groups":["sudo"]}`),
		task("service", "state", `{"type":"service","name":"nginx","active":true,"enabled":true}`),
		task("firewall", "state", `{"type":"firewall","port":"22","action":"allow"}`),
	}
	grade := academy.GradeLab(tasks, state, nil, 70)
	if !grade.Passed || grade.Score != 100 {
		t.Fatalf("expected passed 100%%, got passed=%t score=%.1f results=%+v", grade.Passed, grade.Score, grade.Results)
	}
	if len(grade.Results) != 3 {
		t.Fatalf("expected 3 results, got %d", len(grade.Results))
	}
}

func TestGradeLabFailsUnchangedState(t *testing.T) {
	state := academy.NewSimState("ubuntu")
	tasks := []models.LabTask{
		task("user", "state", `{"type":"user","name":"deploy"}`),
		task("service", "state", `{"type":"service","name":"nginx","active":true}`),
	}
	grade := academy.GradeLab(tasks, state, nil, 70)
	if grade.Passed {
		t.Fatal("unchanged lab state must not pass")
	}
	if grade.Score != 0 {
		t.Fatalf("expected 0%%, got %.1f", grade.Score)
	}
}

func TestGradeLabAnswerAndFile(t *testing.T) {
	state := academy.NewSimState("linux")
	if _, err := academy.Execute(&state, "echo 'UUID=academy-root / ext4 defaults 0 1' > /etc/fstab"); err != nil {
		t.Fatal(err)
	}
	tasks := []models.LabTask{
		task("fstab", "state", `{"type":"file","path":"/etc/fstab","contains":"UUID=academy-root"}`),
		task("choice", "answer", `{"accepted":["memory.max","MemoryMax"]}`),
	}
	grade := academy.GradeLab(tasks, state, map[string]string{"choice": "memory.max"}, 70)
	if !grade.Passed {
		t.Fatalf("expected pass, got %+v", grade)
	}
}

func TestGradeAssessment(t *testing.T) {
	questions := []models.AssessmentQuestion{
		{QuestionType: "single_choice", Prompt: "q1", Options: `["a","b"]`, CorrectAnswer: `["1"]`, Points: 10},
		{QuestionType: "multiple_choice", Prompt: "q2", Options: `["a","b","c"]`, CorrectAnswer: `["0","2"]`, Points: 10},
		{QuestionType: "short_answer", Prompt: "q3", CorrectAnswer: `["memory.max","MemoryMax"]`, Points: 10},
	}
	assessment := models.Assessment{PassScore: 70}
	answers := map[string]any{
		"q1": "1",
		"q2": []any{"2", "0"},
		"q3": "MemoryMax",
	}
	grade := academy.GradeAssessment(assessment, questions, answers)
	if grade.Score != 100 || !grade.Passed {
		t.Fatalf("expected 100%% pass, got %.1f (passed=%t) results=%+v", grade.Score, grade.Passed, grade.Results)
	}
	grade = academy.GradeAssessment(assessment, questions, map[string]any{"q1": "0"})
	if grade.Passed {
		t.Fatal("one wrong answer out of three must not reach 70%")
	}
}

func TestCertificationEvaluation(t *testing.T) {
	req := academy.ParseCertificationRequirements(`{
		"course_slugs":["linux-1"],
		"lab_slugs":["lab-1"],
		"min_lab_score":70,
		"min_quiz_score":70,
		"requires_practical":true,
		"practical_course_slugs":["linux-1"]
	}`)
	evidence := academy.CertificationEvidence{
		CompletedCourses:  map[string]bool{"linux-1": true},
		PassedLabs:        map[string]float64{"lab-1": 80},
		PassedAssessments: map[string]float64{"linux-1": 90},
		PassedPractical:   map[string]float64{"linux-1": 75},
	}
	evaluation := academy.EvaluateCertification(req, evidence)
	if !evaluation.Eligible {
		t.Fatalf("expected eligible, missing=%v checks=%+v", evaluation.Missing, evaluation.Checks)
	}
	evidence.PassedLabs["lab-1"] = 50
	evaluation = academy.EvaluateCertification(req, evidence)
	if evaluation.Eligible {
		t.Fatal("a lab below the minimum score must block certification")
	}
}

func TestTerminalToken(t *testing.T) {
	secret := "test-secret"
	session := "11111111-1111-1111-1111-111111111111"
	user := "22222222-2222-2222-2222-222222222222"
	token, _ := academy.IssueTerminalToken(secret, session, user, time.Minute)
	if err := academy.VerifyTerminalTokenFor(secret, token, session, user); err != nil {
		t.Fatalf("valid token rejected: %v", err)
	}
	if err := academy.VerifyTerminalTokenFor(secret, token, session, "33333333-3333-3333-3333-333333333333"); err == nil {
		t.Fatal("token must be bound to its user")
	}
	if err := academy.VerifyTerminalTokenFor("other-secret", token, session, user); err == nil {
		t.Fatal("token must be bound to the signing secret")
	}
}

func TestExtractCommandsFromTutorMarkdown(t *testing.T) {
	commands := academy.ExtractCommands("Run this:\n\n`sudo systemctl status nginx`\n\n$ kubectl get pods\n")
	if len(commands) != 2 {
		t.Fatalf("expected 2 commands, got %d: %+v", len(commands), commands)
	}
	if commands[0].Command != "sudo systemctl status nginx" || commands[0].Risk != academy.RiskReadOnly {
		t.Fatalf("unexpected first command: %+v", commands[0])
	}
}

func TestCommandRiskClassification(t *testing.T) {
	cases := []struct {
		command string
		risk    string
	}{
		{"systemctl status nginx", academy.RiskReadOnly},
		{"kubectl get pods -A", academy.RiskReadOnly},
		{"systemctl restart nginx", academy.RiskReversible},
		{"terraform apply", academy.RiskResourceIntensive},
		{"zpool destroy tank", academy.RiskDestructive},
		{"rm -rf /", academy.RiskDestructive},
		{"kubectl delete pod web-1", academy.RiskDestructive},
	}
	for _, testCase := range cases {
		risk, _ := academy.ClassifyCommand(testCase.command)
		if risk != testCase.risk {
			t.Errorf("command %q: risk=%s, want %s", testCase.command, risk, testCase.risk)
		}
	}
}

func TestSimulatorZFSAndKubernetes(t *testing.T) {
	state := academy.NewSimState("storage")
	if out, _ := academy.Execute(&state, "zpool create tank mirror sdb sdc"); out != "created tank" {
		t.Fatalf("unexpected zpool output: %q", out)
	}
	if _, err := academy.Execute(&state, "zfs create tank/data"); err != nil {
		t.Fatal(err)
	}
	poolTask := task("pool", "state", `{"type":"zfs_pool","name":"tank","status":"ONLINE"}`)
	datasetTask := task("dataset", "state", `{"type":"zfs_dataset","name":"tank/data"}`)
	if grade := academy.GradeLab([]models.LabTask{poolTask, datasetTask}, state, nil, 70); !grade.Passed {
		t.Fatalf("expected ZFS state to pass: %+v", grade)
	}
	if _, err := academy.Execute(&state, "zpool offline tank sdb"); err != nil {
		t.Fatal(err)
	}
	if grade := academy.GradeLab([]models.LabTask{poolTask}, state, nil, 70); grade.Passed {
		t.Fatal("degraded pool must not satisfy ONLINE")
	}

	kube := academy.NewSimState("kubernetes")
	if out, _ := academy.Execute(&kube, "kubectl create deployment web --image=nginx --replicas=2"); out != "deployment.apps/web created" {
		t.Fatalf("unexpected kubectl output: %q", out)
	}
	depTask := task("dep", "state", `{"type":"kube_deployment","name":"web","namespace":"default","replicas":2}`)
	podTask := task("pod", "state", `{"type":"kube_pod","name":"web-1","namespace":"default","phase":"Running"}`)
	if grade := academy.GradeLab([]models.LabTask{depTask, podTask}, kube, nil, 70); !grade.Passed {
		t.Fatalf("expected Kubernetes state to pass: %+v", grade)
	}
}

func TestSimulatorTerraformAnsibleAndNamespaces(t *testing.T) {
	state := academy.NewSimState("automation")
	_, _ = academy.Execute(&state, "terraform init")
	_, _ = academy.Execute(&state, "terraform apply")
	_, _ = academy.Execute(&state, "ansible-playbook site.yml")
	grade := academy.GradeLab([]models.LabTask{
		task("tf", "state", `{"type":"terraform","initialized":true,"applied":true}`),
		task("ans", "state", `{"type":"ansible","ran":true}`),
	}, state, nil, 70)
	if !grade.Passed {
		t.Fatalf("expected automation state to pass: %+v", grade)
	}

	network := academy.NewSimState("networking")
	_, _ = academy.Execute(&network, "ip netns add labns")
	ns := academy.GradeLab([]models.LabTask{task("ns", "state", `{"type":"namespace","name":"labns"}`)}, network, nil, 70)
	if !ns.Passed {
		t.Fatalf("expected namespace state to pass: %+v", ns)
	}
}

func TestSimulationProvisioningBuildsState(t *testing.T) {
	// Building the JSON round-trip used by sessions must preserve maps.
	state := academy.NewSimState("docker")
	_, _ = academy.Execute(&state, "docker run -d --name web nginx")
	raw := academy.MarshalState(state)
	restored := academy.UnmarshalState(raw)
	var decoded map[string]any
	if err := json.Unmarshal([]byte(raw), &decoded); err != nil {
		t.Fatalf("state is not valid JSON: %v", err)
	}
	grade := academy.GradeLab([]models.LabTask{
		task("web", "state", `{"type":"docker_container","name":"web","running":true}`),
	}, restored, nil, 70)
	if !grade.Passed {
		t.Fatalf("round-tripped state did not grade: %+v", grade)
	}
}
