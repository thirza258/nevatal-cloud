package academy

import (
	"regexp"
	"strings"
)

// Command classification keeps AI-generated and learner-issued operations in
// the right risk class. The tutor never executes a command; infrastructure
// mutations must flow through the orchestrator's validation and approval.

var destructivePatterns = []struct {
	re     *regexp.Regexp
	reason string
}{
	{regexp.MustCompile(`(?i)\brm\s+(-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r)\s+(/|/\*|~)\s*$`), "recursive deletion of a root or home path"},
	{regexp.MustCompile(`(?i)\bmkfs(\.\w+)?\b`), "filesystem creation destroys existing data"},
	{regexp.MustCompile(`(?i)\b(dd|shred|wipefs)\b.*\bof=/dev/`), "raw block-device write"},
	{regexp.MustCompile(`(?i)\bzpool\s+destroy\b`), "destroys a ZFS pool and all datasets"},
	{regexp.MustCompile(`(?i)\bzfs\s+destroy\b`), "destroys a ZFS dataset or snapshot"},
	{regexp.MustCompile(`(?i)\bpvesh\s+(delete|set)\b.*/(qemu|lxc)/`), "deletes or reconfigures a virtual machine"},
	{regexp.MustCompile(`(?i)\bqm\s+(destroy|stop)\b`), "destroys or stops a virtual machine"},
	{regexp.MustCompile(`(?i)\bpct\s+(destroy|stop)\b`), "destroys or stops a container"},
	{regexp.MustCompile(`(?i)\bkubectl\s+delete\b`), "deletes Kubernetes resources"},
	{regexp.MustCompile(`(?i)\bdocker\s+(rm|kill|system\s+prune)\b`), "removes containers or prunes data"},
	{regexp.MustCompile(`(?i)\b(reboot|shutdown|poweroff|halt)\b`), "takes the host down"},
	{regexp.MustCompile(`(?i)\b(drop\s+(database|table)|truncate\s+table)\b`), "destroys database contents"},
	{regexp.MustCompile(`(?i)\buserdel\s+-r\b`), "deletes a user and their home directory"},
	{regexp.MustCompile(`(?i)\bchmod\s+-R\s+777\s+/\s*$`), "removes all permission boundaries"},
	{regexp.MustCompile(`(?i)\b(curl|wget)\b[^|]*\|\s*(ba)?sh\b`), "executes untrusted downloaded code"},
	{regexp.MustCompile(`(?i)>\s*/etc/(passwd|shadow|fstab)\s*$`), "overwrites a critical system file"},
	{regexp.MustCompile(`(?i)\b(iptables|nft)\b.*\b(flush|delete)\b.*\b(ruleset|INPUT|FORWARD)\b`), "removes firewall policy"},
}

var resourcePatterns = []struct {
	re     *regexp.Regexp
	reason string
}{
	{regexp.MustCompile(`(?i)\bapt(-get)?\s+(dist-)?upgrade\b`), "upgrades every installed package"},
	{regexp.MustCompile(`(?i)\bdocker\s+build\b`), "builds container images"},
	{regexp.MustCompile(`(?i)\bzpool\s+(create|add|attach|replace)\b`), "creates or reshapes storage pools"},
	{regexp.MustCompile(`(?i)\bkubectl\s+(apply|create|scale|rollout)\b`), "changes cluster workloads"},
	{regexp.MustCompile(`(?i)\bterraform\s+(apply|destroy)\b`), "changes real infrastructure"},
	{regexp.MustCompile(`(?i)\bansible(-playbook)?\b`), "runs configuration across hosts"},
	{regexp.MustCompile(`(?i)\b(pvesh\s+(create|set|start|stop)|qm\s+(create|start|migrate)|pct\s+(create|start))\b`), "changes virtualization state"},
	{regexp.MustCompile(`(?i)\b(stress|stress-ng|fio|sysbench)\b`), "generates sustained load"},
	{regexp.MustCompile(`(?i)\bfind\s+/\s+.*-exec\b`), "may traverse and modify the whole filesystem"},
}

var readOnlyPrefixes = []string{
	"ls", "cat", "pwd", "whoami", "id", "groups", "uname", "hostname", "date", "uptime",
	"df", "du", "free", "ps", "top", "ss", "ip addr", "ip route", "ping", "traceroute",
	"systemctl status", "systemctl list-units", "journalctl", "dmesg", "lsblk", "lsof",
	"docker ps", "docker images", "docker logs", "docker inspect", "kubectl get", "kubectl describe",
	"zpool status", "zpool list", "zfs list", "zfs get", "pvesh get", "qm list", "pct list",
	"pvesm status", "git status", "git log", "git diff", "apt list", "dpkg -l", "which",
	"grep", "head", "tail", "wc", "sort", "uniq", "stat", "file", "lsmod", "sysctl",
}

// ClassifyCommand returns a risk level and rationale for one command.
func ClassifyCommand(command string) (string, string) {
	trimmed := strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(command), "$"))
	if trimmed == "" {
		return RiskReadOnly, "empty command"
	}
	for strings.HasPrefix(strings.ToLower(trimmed), "sudo ") {
		trimmed = strings.TrimSpace(trimmed[len("sudo "):])
	}
	lower := strings.ToLower(trimmed)
	for _, p := range destructivePatterns {
		if p.re.MatchString(lower) {
			return RiskDestructive, p.reason
		}
	}
	for _, p := range resourcePatterns {
		if p.re.MatchString(lower) {
			return RiskResourceIntensive, p.reason
		}
	}
	for _, prefix := range readOnlyPrefixes {
		if lower == prefix || strings.HasPrefix(lower, prefix+" ") {
			return RiskReadOnly, "read-only inspection"
		}
	}
	return RiskReversible, "configuration change that can be rolled back"
}

// ExtractCommands finds shell-looking lines in tutor prose. It deliberately
// reports only complete lines so risk metadata stays trustworthy.
func ExtractCommands(text string) []ClassifiedCommand {
	var out []ClassifiedCommand
	seen := map[string]bool{}
	for _, raw := range strings.Split(text, "\n") {
		line := strings.TrimSpace(raw)
		line = strings.TrimPrefix(line, "$ ")
		line = strings.TrimPrefix(line, "# ")
		line = strings.TrimSpace(strings.Trim(line, "`"))
		if line == "" || strings.HasPrefix(line, "```") {
			continue
		}
		if !looksLikeCommand(line) {
			continue
		}
		if seen[line] {
			continue
		}
		seen[line] = true
		risk, reason := ClassifyCommand(line)
		out = append(out, ClassifiedCommand{Command: line, Risk: risk, Reason: reason})
		if len(out) >= 25 {
			break
		}
	}
	return out
}

func looksLikeCommand(line string) bool {
	first := strings.Fields(line)
	if len(first) == 0 {
		return false
	}
	head := first[0]
	known := map[string]bool{
		"sudo": true, "ls": true, "cat": true, "pwd": true, "cd": true, "echo": true,
		"systemctl": true, "journalctl": true, "apt": true, "apt-get": true, "docker": true,
		"kubectl": true, "zfs": true, "zpool": true, "pvesh": true, "qm": true, "pct": true,
		"ip": true, "ss": true, "ping": true, "ufw": true, "nft": true, "crontab": true,
		"useradd": true, "usermod": true, "chmod": true, "chown": true, "mkdir": true,
		"touch": true, "rm": true, "cp": true, "mv": true, "terraform": true, "ansible": true,
		"ansible-playbook": true, "helm": true, "curl": true, "wget": true, "grep": true,
		"head": true, "tail": true, "free": true, "df": true, "lsblk": true, "sysctl": true,
	}
	if known[head] {
		return true
	}
	return strings.HasPrefix(head, "./") || strings.HasPrefix(head, "/usr/")
}

// RiskAtLeast compares risk levels. Destructive > resource intensive >
// reversible > read only.
func RiskAtLeast(risk, threshold string) bool {
	order := map[string]int{RiskReadOnly: 0, RiskReversible: 1, RiskResourceIntensive: 2, RiskDestructive: 3}
	return order[risk] >= order[threshold]
}

// MaxRisk returns the highest risk in a list.
func MaxRisk(commands []ClassifiedCommand) string {
	max := RiskReadOnly
	for _, cmd := range commands {
		if RiskAtLeast(cmd.Risk, max) {
			max = cmd.Risk
		}
	}
	return max
}
