package academy

import (
	"encoding/json"
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

// Simulation state is the isolated, per-session environment backing a
// shared-simulation or simulated disposable lab. No command ever reaches the
// host: every mutation is applied to this JSON document, which is also what
// automated grading inspects.

type SimFile struct {
	Content string `json:"content"`
	Mode    string `json:"mode"`
	Owner   string `json:"owner"`
	IsDir   bool   `json:"is_dir,omitempty"`
}

type SimUser struct {
	Groups []string `json:"groups"`
	Home   string   `json:"home"`
	Shell  string   `json:"shell"`
}

type SimService struct {
	Active      bool   `json:"active"`
	Enabled     bool   `json:"enabled"`
	Description string `json:"description"`
}

type SimFirewallRule struct {
	Port     string `json:"port"`
	Protocol string `json:"protocol"`
	Action   string `json:"action"`
	From     string `json:"from"`
}

type SimContainer struct {
	Image   string `json:"image"`
	Running bool   `json:"running"`
	Ports   string `json:"ports"`
	Command string `json:"command"`
}

type SimKubePod struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	Phase     string `json:"phase"`
	Image     string `json:"image"`
	Restarts  int    `json:"restarts"`
}

type SimKubeDeployment struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	Replicas  int    `json:"replicas"`
	Ready     int    `json:"ready"`
	Image     string `json:"image"`
}

type SimKubeService struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	Type      string `json:"type"`
	ClusterIP string `json:"cluster_ip"`
	Ports     string `json:"ports"`
}

type SimKubeNode struct {
	Name   string `json:"name"`
	Status string `json:"status"`
	Roles  string `json:"roles"`
}

type SimZFSPool struct {
	Name   string   `json:"name"`
	Layout string   `json:"layout"`
	Status string   `json:"status"`
	Disks  []string `json:"disks"`
	Size   string   `json:"size"`
}

type SimZFSDataset struct {
	Name        string `json:"name"`
	Pool        string `json:"pool"`
	Mountpoint  string `json:"mountpoint"`
	Compression string `json:"compression"`
	Used        string `json:"used"`
}

type SimDisk struct {
	Name  string `json:"name"`
	Size  string `json:"size"`
	Type  string `json:"type"`
	Model string `json:"model"`
}

type SimMount struct {
	Source  string `json:"source"`
	Target  string `json:"target"`
	FSType  string `json:"fstype"`
	Options string `json:"options"`
}

type SimPVENode struct {
	Name   string `json:"name"`
	Status string `json:"status"`
	CPU    int    `json:"cpu"`
	Memory int    `json:"memory_mb"`
}

type SimState struct {
	Hostname        string                       `json:"hostname"`
	Cwd             string                       `json:"cwd"`
	Files           map[string]SimFile           `json:"files"`
	Users           map[string]SimUser           `json:"users"`
	Packages        map[string]bool              `json:"packages"`
	Services        map[string]SimService        `json:"services"`
	Firewall        []SimFirewallRule            `json:"firewall"`
	Containers      map[string]SimContainer      `json:"containers"`
	Networks        map[string]bool              `json:"docker_networks"`
	Images          map[string]bool              `json:"images"`
	KubePods        map[string]SimKubePod        `json:"kube_pods"`
	KubeDeployments map[string]SimKubeDeployment `json:"kube_deployments"`
	KubeServices    map[string]SimKubeService    `json:"kube_services"`
	KubeNodes       map[string]SimKubeNode       `json:"kube_nodes"`
	ZFSPools        map[string]SimZFSPool        `json:"zfs_pools"`
	ZFSDatasets     map[string]SimZFSDataset     `json:"zfs_datasets"`
	Disks           map[string]SimDisk           `json:"disks"`
	Mounts          map[string]SimMount          `json:"mounts"`
	Sysctl          map[string]string            `json:"sysctl"`
	Cron            []string                     `json:"cron"`
	Answers         map[string]string            `json:"answers"`
	Env             map[string]string            `json:"env"`
	PVENodes        map[string]SimPVENode        `json:"pve_nodes"`
	PBSDatastores   map[string]bool              `json:"pbs_datastores"`
	Terraform       map[string]bool              `json:"terraform"`
	Ansible         map[string]bool              `json:"ansible"`
	Transcript      []string                     `json:"transcript"`
	Automation      map[string]string            `json:"automation"`
}

// EnsureInit initializes every map so zero-value states are usable.
func (s *SimState) EnsureInit() {
	if s.Hostname == "" {
		s.Hostname = "lab-node"
	}
	if s.Cwd == "" {
		s.Cwd = "/root"
	}
	if s.Files == nil {
		s.Files = map[string]SimFile{}
	}
	if s.Users == nil {
		s.Users = map[string]SimUser{}
	}
	if s.Packages == nil {
		s.Packages = map[string]bool{}
	}
	if s.Services == nil {
		s.Services = map[string]SimService{}
	}
	if s.Containers == nil {
		s.Containers = map[string]SimContainer{}
	}
	if s.Images == nil {
		s.Images = map[string]bool{}
	}
	if s.Networks == nil {
		s.Networks = map[string]bool{}
	}
	if s.KubePods == nil {
		s.KubePods = map[string]SimKubePod{}
	}
	if s.KubeDeployments == nil {
		s.KubeDeployments = map[string]SimKubeDeployment{}
	}
	if s.KubeServices == nil {
		s.KubeServices = map[string]SimKubeService{}
	}
	if s.KubeNodes == nil {
		s.KubeNodes = map[string]SimKubeNode{}
	}
	if s.ZFSPools == nil {
		s.ZFSPools = map[string]SimZFSPool{}
	}
	if s.ZFSDatasets == nil {
		s.ZFSDatasets = map[string]SimZFSDataset{}
	}
	if s.Disks == nil {
		s.Disks = map[string]SimDisk{}
	}
	if s.Mounts == nil {
		s.Mounts = map[string]SimMount{}
	}
	if s.Sysctl == nil {
		s.Sysctl = map[string]string{}
	}
	if s.Env == nil {
		s.Env = map[string]string{}
	}
	if s.PVENodes == nil {
		s.PVENodes = map[string]SimPVENode{}
	}
	if s.PBSDatastores == nil {
		s.PBSDatastores = map[string]bool{}
	}
	if s.Terraform == nil {
		s.Terraform = map[string]bool{}
	}
	if s.Ansible == nil {
		s.Ansible = map[string]bool{}
	}
	if s.Automation == nil {
		s.Automation = map[string]string{}
	}
}

// NewSimState returns the initial state for a lab environment.
func NewSimState(environment string) SimState {
	s := SimState{
		Hostname: "lab-node",
		Cwd:      "/root",
		Files: map[string]SimFile{
			"/etc/os-release":      {Content: "PRETTY_NAME=\"Ubuntu 24.04.1 LTS\"\nVERSION_ID=\"24.04\"\nID=ubuntu\n", Mode: "0644", Owner: "root:root"},
			"/etc/hostname":        {Content: "lab-node\n", Mode: "0644", Owner: "root:root"},
			"/etc/passwd":          {Content: "root:x:0:0:root:/root:/bin/bash\nubuntu:x:1000:1000:Ubuntu:/home/ubuntu:/bin/bash\n", Mode: "0644", Owner: "root:root"},
			"/etc/ssh/sshd_config": {Content: "# Nevatal Academy lab sshd configuration\nPermitRootLogin yes\nPasswordAuthentication yes\n", Mode: "0600", Owner: "root:root"},
			"/root/.bashrc":        {Content: "# ~/.bashrc\nexport HISTSIZE=1000\n", Mode: "0644", Owner: "root:root"},
			"/home/ubuntu":         {IsDir: true, Mode: "0755", Owner: "ubuntu:ubuntu"},
		},
		Users: map[string]SimUser{
			"root":   {Groups: []string{"root"}, Home: "/root", Shell: "/bin/bash"},
			"ubuntu": {Groups: []string{"ubuntu", "sudo"}, Home: "/home/ubuntu", Shell: "/bin/bash"},
		},
		Packages: map[string]bool{
			"bash": true, "coreutils": true, "systemd": true, "apt": true, "openssh-server": true,
		},
		Services: map[string]SimService{
			"ssh":              {Active: true, Enabled: true, Description: "OpenBSD Secure Shell server"},
			"systemd-journald": {Active: true, Enabled: true, Description: "Journal Service"},
		},
		Containers:      map[string]SimContainer{},
		Networks:        map[string]bool{},
		Images:          map[string]bool{},
		KubePods:        map[string]SimKubePod{},
		KubeDeployments: map[string]SimKubeDeployment{},
		KubeServices:    map[string]SimKubeService{},
		KubeNodes:       map[string]SimKubeNode{},
		ZFSPools:        map[string]SimZFSPool{},
		ZFSDatasets:     map[string]SimZFSDataset{},
		Disks: map[string]SimDisk{
			"sda": {Name: "sda", Size: "50G", Type: "disk", Model: "QEMU HARDDISK"},
			"sdb": {Name: "sdb", Size: "100G", Type: "disk", Model: "QEMU HARDDISK"},
			"sdc": {Name: "sdc", Size: "100G", Type: "disk", Model: "QEMU HARDDISK"},
		},
		Mounts: map[string]SimMount{
			"/": {Source: "/dev/sda1", Target: "/", FSType: "ext4", Options: "rw,relatime"},
		},
		Sysctl: map[string]string{
			"net.ipv4.ip_forward": "0",
			"vm.swappiness":       "60",
		},
		Env:        map[string]string{"PATH": "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"},
		PVENodes:   map[string]SimPVENode{"pve-lab": {Name: "pve-lab", Status: "online", CPU: 8, Memory: 16384}},
		Terraform:  map[string]bool{},
		Ansible:    map[string]bool{},
		Automation: map[string]string{},
	}
	s.EnsureInit()
	switch strings.ToLower(environment) {
	case "docker", "devops":
		s.Packages["docker.io"] = true
		s.Services["docker"] = SimService{Active: true, Enabled: true, Description: "Docker Application Container Engine"}
		s.Files["/etc/docker/daemon.json"] = SimFile{Content: "{\n  \"log-driver\": \"json-file\"\n}\n", Mode: "0644", Owner: "root:root"}
	case "kubernetes", "k3s":
		s.Packages["kubectl"] = true
		s.Packages["k3s"] = true
		s.Services["k3s"] = SimService{Active: true, Enabled: true, Description: "Lightweight Kubernetes"}
		s.KubeNodes["lab-node"] = SimKubeNode{Name: "lab-node", Status: "Ready", Roles: "control-plane,master"}
		s.Files["/etc/rancher/k3s/k3s.yaml"] = SimFile{Content: "apiVersion: v1\nkind: Config\nclusters:\n- cluster:\n    server: https://127.0.0.1:6443\n  name: default\n", Mode: "0600", Owner: "root:root"}
	case "networking", "network":
		s.Packages["iproute2"] = true
		s.Packages["nftables"] = true
		s.Packages["ufw"] = true
		s.Packages["wireguard-tools"] = true
		s.Sysctl["net.ipv4.ip_forward"] = "1"
		s.Files["/etc/netplan/01-lab.yaml"] = SimFile{Content: "network:\n  version: 2\n  ethernets:\n    eth1:\n      addresses: [10.10.0.2/24]\n", Mode: "0600", Owner: "root:root"}
	case "proxmox", "virtualization", "pve":
		s.Packages["proxmox-ve"] = true
		s.Packages["pve-manager"] = true
		s.Services["pveproxy"] = SimService{Active: true, Enabled: true, Description: "PVE Proxy Daemon"}
		s.Services["pvedaemon"] = SimService{Active: true, Enabled: true, Description: "PVE API Daemon"}
		s.Services["corosync"] = SimService{Active: false, Enabled: false, Description: "Corosync Cluster Engine"}
		s.Files["/etc/pve/storage.cfg"] = SimFile{Content: "dir: local\n\tpath /var/lib/vz\n\tcontent iso,vztmpl,backup\n\nzfspool: tank\n\tpool tank\n\tcontent images,rootdir\n", Mode: "0644", Owner: "root:root"}
		s.ZFSPools["tank"] = SimZFSPool{Name: "tank", Layout: "mirror", Status: "ONLINE", Disks: []string{"sdb", "sdc"}, Size: "99.5G"}
	case "storage", "zfs":
		s.Packages["zfsutils-linux"] = true
		s.Packages["nfs-kernel-server"] = true
		s.Services["nfs-server"] = SimService{Active: false, Enabled: false, Description: "NFS server"}
	case "security":
		s.Packages["ufw"] = true
		s.Packages["fail2ban"] = true
		s.Packages["auditd"] = true
		s.Packages["apparmor"] = true
		s.Services["fail2ban"] = SimService{Active: true, Enabled: true, Description: "Fail2Ban Service"}
		s.Services["auditd"] = SimService{Active: true, Enabled: true, Description: "Security Auditing Service"}
	case "database", "postgres", "redis":
		s.Packages["postgresql"] = true
		s.Packages["redis-server"] = true
		s.Services["postgresql"] = SimService{Active: true, Enabled: true, Description: "PostgreSQL RDBMS"}
		s.Services["redis-server"] = SimService{Active: true, Enabled: true, Description: "Advanced key-value store"}
	case "sre", "monitoring", "observability":
		s.Packages["prometheus"] = true
		s.Packages["grafana"] = true
		s.Packages["loki"] = true
		s.Services["prometheus"] = SimService{Active: true, Enabled: true, Description: "Prometheus monitoring system"}
		s.Services["grafana-server"] = SimService{Active: true, Enabled: true, Description: "Grafana observability platform"}
		s.Services["loki"] = SimService{Active: true, Enabled: true, Description: "Loki log aggregation"}
	case "automation", "ansible", "terraform":
		s.Packages["ansible"] = true
		s.Packages["terraform"] = true
		s.Packages["git"] = true
	case "backup", "pbs":
		s.Packages["proxmox-backup-server"] = true
		s.Services["proxmox-backup"] = SimService{Active: true, Enabled: true, Description: "Proxmox Backup Server"}
		s.PBSDatastores["lab-store"] = true
	}
	return s
}

func (s *SimState) resolve(path string) string {
	if path == "" || path == "." {
		return s.Cwd
	}
	if strings.HasPrefix(path, "~") {
		home := "/root"
		if u, ok := s.Users["ubuntu"]; ok && s.Cwd == u.Home {
			home = u.Home
		}
		return strings.Replace(path, "~", home, 1)
	}
	if strings.HasPrefix(path, "/") {
		return cleanPath(path)
	}
	return cleanPath(s.Cwd + "/" + path)
}

func cleanPath(p string) string {
	parts := strings.Split(p, "/")
	stack := make([]string, 0, len(parts))
	for _, part := range parts {
		switch part {
		case "", ".":
			continue
		case "..":
			if len(stack) > 0 {
				stack = stack[:len(stack)-1]
			}
		default:
			stack = append(stack, part)
		}
	}
	return "/" + strings.Join(stack, "/")
}

// Execute runs one shell line against the state and returns terminal output.
func Execute(state *SimState, line string) (string, error) {
	state.EnsureInit()
	line = strings.TrimSpace(line)
	if line == "" {
		return "", nil
	}
	if len(state.Transcript) < 500 {
		state.Transcript = append(state.Transcript, line)
	} else {
		state.Transcript = append(state.Transcript[1:], line)
	}
	statements := splitStatements(line)
	var outputs []string
	for _, statement := range statements {
		out, stop := executeStatement(state, statement)
		if out != "" {
			outputs = append(outputs, out)
		}
		if stop {
			break
		}
	}
	return strings.Join(outputs, "\n"), nil
}

func executeStatement(state *SimState, statement string) (string, bool) {
	statement = strings.TrimSpace(statement)
	if statement == "" {
		return "", false
	}
	// Strip a leading sudo.
	fields := tokenize(statement)
	if len(fields) == 0 {
		return "", false
	}
	if fields[0] == "sudo" {
		fields = fields[1:]
		if len(fields) == 0 {
			return "", false
		}
	}

	// Handle pipes by giving the right-hand command the left output as stdin.
	if idx := indexToken(fields, "|"); idx >= 0 {
		left, stop := executeStatement(state, strings.Join(fields[:idx], " "))
		if stop {
			return left, true
		}
		return runPipe(state, fields[idx+1:], left), false
	}

	// Handle output redirection.
	redirect := ""
	appendMode := false
	for i, tok := range fields {
		if tok == ">" || tok == ">>" {
			appendMode = tok == ">>"
			if i+1 < len(fields) {
				redirect = state.resolve(fields[i+1])
			}
			fields = fields[:i]
			break
		}
	}
	if redirect != "" {
		out, _ := executeStatement(state, strings.Join(fields, " "))
		existing := state.Files[redirect]
		if appendMode && existing.Content != "" {
			existing.Content += "\n" + out
		} else {
			existing.Content = out
		}
		if existing.Mode == "" {
			existing.Mode = "0644"
		}
		if existing.Owner == "" {
			existing.Owner = "root:root"
		}
		state.Files[redirect] = existing
		return "", false
	}

	cmd := fields[0]
	args := fields[1:]
	switch cmd {
	case "help":
		return shellHelp(), false
	case "clear":
		return "\033[2J\033[H", false
	case "exit", "logout":
		return "", true
	case "pwd":
		return state.Cwd, false
	case "cd":
		target := "/root"
		if len(args) > 0 {
			target = args[0]
		}
		path := state.resolve(target)
		if f, ok := state.Files[path]; ok && !f.IsDir {
			return fmt.Sprintf("bash: cd: %s: Not a directory", target), false
		}
		state.Cwd = path
		return "", false
	case "whoami":
		return "ubuntu", false
	case "id":
		u := state.Users["ubuntu"]
		groups := append([]string{"ubuntu"}, u.Groups...)
		return fmt.Sprintf("uid=1000(ubuntu) gid=1000(ubuntu) groups=1000(ubuntu),%s", strings.Join(groups, ",")), false
	case "groups":
		u := state.Users["ubuntu"]
		return strings.Join(u.Groups, " "), false
	case "hostname":
		if len(args) > 0 {
			state.Hostname = args[0]
			return "", false
		}
		return state.Hostname, false
	case "date":
		return "Sat Dec 10 12:00:00 UTC 2026", false
	case "uptime":
		return " 12:00:00 up 42 days,  3:14,  1 user,  load average: 0.08, 0.03, 0.01", false
	case "uname":
		return "Linux " + state.Hostname + " 6.8.0-51-generic #52-Ubuntu SMP PREEMPT_DYNAMIC x86_64 GNU/Linux", false
	case "ls":
		return simLs(state, args), false
	case "cat":
		if len(args) == 0 {
			return "cat: missing operand", false
		}
		var out []string
		for _, a := range args {
			path := state.resolve(a)
			if f, ok := state.Files[path]; ok && !f.IsDir {
				out = append(out, strings.TrimRight(f.Content, "\n"))
			} else {
				out = append(out, fmt.Sprintf("cat: %s: No such file or directory", a))
			}
		}
		return strings.Join(out, "\n"), false
	case "head", "tail":
		n := 10
		var file string
		for i := 0; i < len(args); i++ {
			if args[i] == "-n" && i+1 < len(args) {
				n, _ = strconv.Atoi(args[i+1])
				i++
			} else if !strings.HasPrefix(args[i], "-") {
				file = args[i]
			}
		}
		f, ok := state.Files[state.resolve(file)]
		if !ok {
			return fmt.Sprintf("%s: cannot open '%s' for reading: No such file or directory", cmd, file), false
		}
		lines := strings.Split(strings.TrimRight(f.Content, "\n"), "\n")
		if cmd == "head" && len(lines) > n {
			lines = lines[:n]
		}
		if cmd == "tail" && len(lines) > n {
			lines = lines[len(lines)-n:]
		}
		return strings.Join(lines, "\n"), false
	case "echo":
		return strings.Join(args, " "), false
	case "printf":
		if len(args) == 0 {
			return "", false
		}
		return strings.ReplaceAll(args[0], "\\n", "\n"), false
	case "touch":
		for _, a := range args {
			path := state.resolve(a)
			if _, ok := state.Files[path]; !ok {
				state.Files[path] = SimFile{Content: "", Mode: "0644", Owner: "root:root"}
			}
		}
		return "", false
	case "mkdir":
		parents := false
		var paths []string
		for _, a := range args {
			if a == "-p" {
				parents = true
			} else if !strings.HasPrefix(a, "-") {
				paths = append(paths, a)
			}
		}
		for _, p := range paths {
			path := state.resolve(p)
			if _, ok := state.Files[path]; ok && !parents {
				return fmt.Sprintf("mkdir: cannot create directory '%s': File exists", p), false
			}
			state.Files[path] = SimFile{IsDir: true, Mode: "0755", Owner: "root:root"}
		}
		return "", false
	case "rm":
		recursive := false
		var paths []string
		for _, a := range args {
			if strings.HasPrefix(a, "-") {
				if strings.Contains(a, "r") || strings.Contains(a, "R") {
					recursive = true
				}
			} else {
				paths = append(paths, a)
			}
		}
		for _, p := range paths {
			path := state.resolve(p)
			if f, ok := state.Files[path]; ok && f.IsDir && !recursive {
				return fmt.Sprintf("rm: cannot remove '%s': Is a directory", p), false
			}
			delete(state.Files, path)
			for key := range state.Files {
				if strings.HasPrefix(key, path+"/") {
					delete(state.Files, key)
				}
			}
		}
		return "", false
	case "cp", "mv":
		if len(args) < 2 {
			return cmd + ": missing destination file operand", false
		}
		src := state.resolve(args[0])
		dst := state.resolve(args[1])
		f, ok := state.Files[src]
		if !ok {
			return fmt.Sprintf("%s: cannot stat '%s': No such file or directory", cmd, args[0]), false
		}
		state.Files[dst] = f
		if cmd == "mv" {
			delete(state.Files, src)
		}
		return "", false
	case "chmod":
		if len(args) < 2 {
			return "chmod: missing operand", false
		}
		mode := args[0]
		for _, p := range args[1:] {
			path := state.resolve(p)
			f, ok := state.Files[path]
			if !ok {
				return fmt.Sprintf("chmod: cannot access '%s': No such file or directory", p), false
			}
			f.Mode = mode
			state.Files[path] = f
		}
		return "", false
	case "sed":
		return simSed(state, args), false
	case "vi", "vim", "nano", "emacs":
		return "Interactive editors are disabled in this lab. Use `echo ... > file`, `sed -i`, or `tee` to edit files.", false
	case "chown":
		if len(args) < 2 {
			return "chown: missing operand", false
		}
		owner := args[0]
		for _, p := range args[1:] {
			path := state.resolve(p)
			f, ok := state.Files[path]
			if !ok {
				return fmt.Sprintf("chown: cannot access '%s': No such file or directory", p), false
			}
			f.Owner = owner
			state.Files[path] = f
		}
		return "", false
	case "useradd", "adduser":
		return simUserAdd(state, args), false
	case "usermod":
		return simUserMod(state, args), false
	case "userdel", "deluser":
		for _, a := range args {
			if !strings.HasPrefix(a, "-") {
				delete(state.Users, a)
			}
		}
		return "", false
	case "passwd":
		return "passwd: password updated successfully", false
	case "apt", "apt-get":
		return simApt(state, args), false
	case "dpkg":
		var lines []string
		for name := range state.Packages {
			lines = append(lines, "ii  "+name)
		}
		sort.Strings(lines)
		return strings.Join(lines, "\n"), false
	case "snap":
		return "snap: simulated package manager; no snaps are installed", false
	case "systemctl":
		return simSystemctl(state, args), false
	case "service":
		if len(args) >= 2 {
			return simSystemctl(state, []string{args[1], args[0]}), false
		}
		return "", false
	case "journalctl":
		return simJournalctl(state, args), false
	case "ufw":
		return simUFW(state, args), false
	case "nft":
		return simNFT(state), false
	case "iptables":
		return "iptables: legacy compatibility layer; use nft or ufw in this lab", false
	case "fail2ban-client":
		return "Status\n|- Number of jail:\t1\n`- jail list:\tsshd", false
	case "auditctl":
		return "enabled 1\nfailure 1\nloginuid_immutable 0 unlocked", false
	case "ip":
		return simIP(state, args), false
	case "ss":
		return simSS(state), false
	case "ping":
		host := "10.10.0.1"
		for _, a := range args {
			if !strings.HasPrefix(a, "-") {
				host = a
			}
		}
		return fmt.Sprintf("PING %s (%s) 56(84) bytes of data.\n64 bytes from %s: icmp_seq=1 ttl=64 time=0.412 ms\n\n--- %s ping statistics ---\n1 packets transmitted, 1 received, 0%% packet loss, time 0ms", host, host, host, host), false
	case "curl", "wget":
		target := ""
		for _, a := range args {
			if !strings.HasPrefix(a, "-") {
				target = a
			}
		}
		if strings.Contains(target, "localhost") && state.Services["nginx"].Active {
			return "<!DOCTYPE html>\n<html><body><h1>Nevatal Academy Lab</h1></body></html>", false
		}
		return fmt.Sprintf("curl: (7) Failed to connect to %s port 80: Connection refused", target), false
	case "docker":
		return simDocker(state, args), false
	case "kubectl", "k3s":
		return simKubectl(state, args), false
	case "helm":
		if len(args) >= 1 && args[0] == "version" {
			return "version.BuildInfo{Version:\"v3.16.0\"}", false
		}
		return "helm: simulated helm (add repositories and charts through manifests in this lab)", false
	case "zpool":
		return simZpool(state, args), false
	case "zfs":
		return simZFS(state, args), false
	case "lsblk":
		return simLsblk(state), false
	case "df":
		return "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        49G  8.2G   38G  18% /", false
	case "free":
		return "               total        used        free      shared  buff/cache   available\nMem:           3.8Gi       612Mi       2.9Gi        12Mi       428Mi       3.1Gi\nSwap:          2.0Gi          0B       2.0Gi", false
	case "ps":
		return "USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\nroot         1  0.0  0.3 168232 11420 ?        Ss   09:00   0:02 /sbin/init\nroot       540  0.0  0.1  15432  8956 ?        Ss   09:00   0:00 /lib/systemd/systemd-journald\nroot       812  0.0  0.2  18244 10240 ?        Ss   09:00   0:00 sshd: /usr/sbin/sshd -D", false
	case "crontab":
		if len(args) > 0 && (args[0] == "-l" || args[0] == "--list") {
			if len(state.Cron) == 0 {
				return "no crontab for root", false
			}
			return strings.Join(state.Cron, "\n"), false
		}
		if len(args) > 0 && (args[0] == "-e" || args[0] == "-r") {
			return "crontab: interactive editor is disabled in this lab; write files under /etc/cron.d/ instead", false
		}
		return "usage: crontab [-l|-e|-r]", false
	case "sysctl":
		return simSysctl(state, args), false
	case "modprobe", "lsmod":
		return "Module                  Size  Used by\noverlay               151552  0\nbr_netfilter           32768  0\n", false
	case "strace":
		return "execve(\"/usr/bin/true\", [\"true\"], 0x7ffd... /* 31 vars */) = 0\nexit_group(0)                           = ?\n+++ exited with 0 +++", false
	case "perf":
		return "perf: simulated counters (use the tracing lessons for methodology)", false
	case "terraform":
		return simTerraform(state, args), false
	case "ansible", "ansible-playbook":
		return simAnsible(state, args), false
	case "pvesh":
		return simPVESh(state, args), false
	case "qm":
		return simQM(state, args), false
	case "pct":
		return simPCT(state, args), false
	case "pvesm":
		return "Name             Type     Status           Total            Used       Available        %\nlocal             dir      active        49202112        12383296        34231552   25.17%\ntank              zfspool  active        99500032        10240000        89260032   10.29%", false
	case "proxmox-backup-manager":
		return "Datastore: lab-store\n  Path: /mnt/datastore/lab-store\n  Comment: Academy backup datastore", false
	case "psql":
		return "psql (16.4 (Ubuntu 16.4-1.pgdg24.04+1))\nType \"help\" for help.\n\nlab=#", false
	case "redis-cli":
		return "PONG", false
	case "git":
		return "On branch main\nnothing to commit, working tree clean", false
	case "grep":
		return simGrep(state, args, ""), false
	case "wc":
		return "0", false
	case "sort", "uniq", "tee", "xargs":
		return "", false
	case "history":
		return strings.Join(state.Transcript, "\n"), false
	case "export":
		for _, a := range args {
			parts := strings.SplitN(a, "=", 2)
			if len(parts) == 2 {
				state.Env[parts[0]] = parts[1]
			}
		}
		return "", false
	case "env":
		var lines []string
		for k, v := range state.Env {
			lines = append(lines, k+"="+v)
		}
		sort.Strings(lines)
		return strings.Join(lines, "\n"), false
	case "source", ".":
		return "", false
	case "which", "command":
		if len(args) > 0 {
			return "/usr/bin/" + args[0], false
		}
		return "", false
	case "man":
		return "No manual entry in this lab. Use the lesson content and `help`.", false
	case "academy":
		return simAcademy(state, args), false
	default:
		return fmt.Sprintf("bash: %s: command not found", cmd), false
	}
}

func splitStatements(line string) []string {
	var out []string
	var current strings.Builder
	inSingle, inDouble := false, false
	for i := 0; i < len(line); i++ {
		c := line[i]
		switch c {
		case '\'':
			if !inDouble {
				inSingle = !inSingle
			}
			current.WriteByte(c)
		case '"':
			if !inSingle {
				inDouble = !inDouble
			}
			current.WriteByte(c)
		case ';':
			if !inSingle && !inDouble {
				if s := strings.TrimSpace(current.String()); s != "" {
					out = append(out, s)
				}
				current.Reset()
				continue
			}
			current.WriteByte(c)
		case '&':
			if !inSingle && !inDouble && i+1 < len(line) && line[i+1] == '&' {
				if s := strings.TrimSpace(current.String()); s != "" {
					out = append(out, s)
				}
				current.Reset()
				i++
				continue
			}
			current.WriteByte(c)
		default:
			current.WriteByte(c)
		}
	}
	if s := strings.TrimSpace(current.String()); s != "" {
		out = append(out, s)
	}
	return out
}

func tokenize(line string) []string {
	var tokens []string
	var current strings.Builder
	inSingle, inDouble, escaped := false, false, false
	flush := func() {
		if current.Len() > 0 {
			tokens = append(tokens, current.String())
			current.Reset()
		}
	}
	for i := 0; i < len(line); i++ {
		c := line[i]
		if escaped {
			current.WriteByte(c)
			escaped = false
			continue
		}
		switch c {
		case '\\':
			if !inSingle {
				escaped = true
				continue
			}
			current.WriteByte(c)
		case '\'':
			if !inDouble {
				inSingle = !inSingle
				continue
			}
			current.WriteByte(c)
		case '"':
			if !inSingle {
				inDouble = !inDouble
				continue
			}
			current.WriteByte(c)
		case ' ', '\t':
			if inSingle || inDouble {
				current.WriteByte(c)
				continue
			}
			flush()
		default:
			current.WriteByte(c)
		}
	}
	flush()
	return tokens
}

func indexToken(tokens []string, target string) int {
	for i, t := range tokens {
		if t == target {
			return i
		}
	}
	return -1
}

func runPipe(state *SimState, right []string, input string) string {
	if len(right) == 0 {
		return input
	}
	if right[0] == "sudo" {
		right = right[1:]
		if len(right) == 0 {
			return input
		}
	}
	switch right[0] {
	case "grep":
		return simGrep(state, right[1:], input)
	case "head":
		lines := strings.Split(input, "\n")
		if len(lines) > 10 {
			lines = lines[:10]
		}
		return strings.Join(lines, "\n")
	case "tail":
		lines := strings.Split(input, "\n")
		if len(lines) > 10 {
			lines = lines[len(lines)-10:]
		}
		return strings.Join(lines, "\n")
	case "wc":
		return strconv.Itoa(len(strings.Split(strings.TrimRight(input, "\n"), "\n")))
	case "sort":
		lines := strings.Split(input, "\n")
		sort.Strings(lines)
		return strings.Join(lines, "\n")
	case "uniq":
		seen := map[string]bool{}
		var out []string
		for _, l := range strings.Split(input, "\n") {
			if !seen[l] {
				seen[l] = true
				out = append(out, l)
			}
		}
		return strings.Join(out, "\n")
	case "tee":
		appendMode := false
		file := ""
		for _, arg := range right[1:] {
			if arg == "-a" {
				appendMode = true
				continue
			}
			if !strings.HasPrefix(arg, "-") {
				file = arg
			}
		}
		if file != "" {
			path := state.resolve(file)
			existing := state.Files[path]
			if appendMode && existing.Content != "" {
				existing.Content += "\n" + input
			} else {
				existing.Content = input
			}
			if existing.Mode == "" {
				existing.Mode = "0644"
			}
			if existing.Owner == "" {
				existing.Owner = "root:root"
			}
			state.Files[path] = existing
		}
		return input
	default:
		return input
	}
}

func simSed(state *SimState, args []string) string {
	inPlace := false
	script := ""
	file := ""
	for _, arg := range args {
		switch {
		case arg == "-i" || strings.HasPrefix(arg, "-i"):
			inPlace = true
		case strings.HasPrefix(arg, "s") && strings.Contains(arg, "/"):
			script = arg
		case !strings.HasPrefix(arg, "-"):
			if script != "" {
				file = arg
			}
		}
	}
	if script == "" || file == "" {
		return "sed: this lab supports only in-place substitution: sed -i 's/old/new/g' <file>"
	}
	parts := strings.Split(script[1:], "/")
	if len(parts) < 3 {
		return "sed: invalid substitution expression"
	}
	old, replacement := parts[0], parts[1]
	path := state.resolve(file)
	f, ok := state.Files[path]
	if !ok {
		return fmt.Sprintf("sed: can't read %s: No such file or directory", file)
	}
	updated := strings.ReplaceAll(f.Content, old, replacement)
	if !inPlace {
		return updated
	}
	f.Content = updated
	state.Files[path] = f
	return ""
}

func simGrep(state *SimState, args []string, input string) string {
	pattern := ""
	ignoreCase := false
	var files []string
	for _, a := range args {
		if strings.HasPrefix(a, "-") {
			if strings.Contains(a, "i") {
				ignoreCase = true
			}
			continue
		}
		if pattern == "" {
			pattern = a
		} else {
			files = append(files, a)
		}
	}
	if input == "" && len(files) > 0 {
		f, ok := state.Files[state.resolve(files[0])]
		if !ok {
			return fmt.Sprintf("grep: %s: No such file or directory", files[0])
		}
		input = f.Content
	}
	re, err := regexp.Compile(pattern)
	if err != nil {
		return "grep: invalid pattern"
	}
	var out []string
	for _, line := range strings.Split(input, "\n") {
		if ignoreCase {
			if strings.Contains(strings.ToLower(line), strings.ToLower(pattern)) {
				out = append(out, line)
			}
		} else if re.MatchString(line) {
			out = append(out, line)
		}
	}
	return strings.Join(out, "\n")
}

func simLs(state *SimState, args []string) string {
	showAll := false
	long := false
	target := ""
	for _, a := range args {
		if strings.HasPrefix(a, "-") {
			if strings.Contains(a, "a") {
				showAll = true
			}
			if strings.Contains(a, "l") {
				long = true
			}
		} else {
			target = a
		}
	}
	path := state.Cwd
	if target != "" {
		path = state.resolve(target)
	}
	if f, ok := state.Files[path]; ok && !f.IsDir {
		return target
	}
	seen := map[string]bool{}
	var entries []string
	prefix := path
	if prefix != "/" {
		prefix += "/"
	}
	for name, f := range state.Files {
		if !strings.HasPrefix(name, prefix) || name == path {
			continue
		}
		rest := strings.TrimPrefix(name, prefix)
		if strings.Contains(rest, "/") {
			continue
		}
		if !showAll && strings.HasPrefix(rest, ".") {
			continue
		}
		seen[rest] = true
		if long {
			mode := f.Mode
			if f.IsDir {
				mode = "drwxr-xr-x"
				rest += "/"
			}
			entries = append(entries, fmt.Sprintf("%s 1 root root 4096 Dec 10 12:00 %s", mode, rest))
		} else {
			if f.IsDir {
				rest += "/"
			}
			entries = append(entries, rest)
		}
	}
	sort.Strings(entries)
	if long {
		return "total " + strconv.Itoa(len(entries)) + "\n" + strings.Join(entries, "\n")
	}
	return strings.Join(entries, "  ")
}

func simUserAdd(state *SimState, args []string) string {
	groups := []string{}
	shell := "/bin/bash"
	name := ""
	for i := 0; i < len(args); i++ {
		switch args[i] {
		case "-m", "--create-home":
		case "-s":
			if i+1 < len(args) {
				shell = args[i+1]
				i++
			}
		case "-G", "-g":
			if i+1 < len(args) {
				groups = strings.Split(args[i+1], ",")
				i++
			}
		default:
			if !strings.HasPrefix(args[i], "-") {
				name = args[i]
			}
		}
	}
	if name == "" {
		return "useradd: missing username"
	}
	if _, ok := state.Users[name]; ok {
		return fmt.Sprintf("useradd: user '%s' already exists", name)
	}
	groupList := append([]string{name}, groups...)
	state.Users[name] = SimUser{Groups: groupList, Home: "/home/" + name, Shell: shell}
	state.Files["/home/"+name] = SimFile{IsDir: true, Mode: "0755", Owner: name + ":" + name}
	return ""
}

func simUserMod(state *SimState, args []string) string {
	name := ""
	var addGroups []string
	for i := 0; i < len(args); i++ {
		if (args[i] == "-aG" || args[i] == "-a" && i+1 < len(args) && strings.HasPrefix(args[i+1], "G")) && i+1 < len(args) {
			addGroups = strings.Split(strings.TrimPrefix(args[i+1], "G"), ",")
			i++
			continue
		}
		if args[i] == "-G" && i+1 < len(args) {
			addGroups = strings.Split(args[i+1], ",")
			i++
			continue
		}
		if args[i] == "-aG" && i+1 < len(args) {
			addGroups = strings.Split(args[i+1], ",")
			i++
			continue
		}
		if !strings.HasPrefix(args[i], "-") {
			name = args[i]
		}
	}
	// Handle the compact "-aG group" spelling used by the lessons.
	for i := 0; i < len(args); i++ {
		if strings.HasPrefix(args[i], "-aG") && len(args[i]) > 3 {
			addGroups = strings.Split(args[i][3:], ",")
		}
	}
	u, ok := state.Users[name]
	if !ok {
		return fmt.Sprintf("usermod: user '%s' does not exist", name)
	}
	for _, g := range addGroups {
		if g != "" && !containsString(u.Groups, g) {
			u.Groups = append(u.Groups, g)
		}
	}
	state.Users[name] = u
	return ""
}

func simApt(state *SimState, args []string) string {
	if len(args) == 0 {
		return "apt: missing command"
	}
	switch args[0] {
	case "update":
		return "Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nReading package lists... Done"
	case "upgrade", "dist-upgrade":
		return "Reading package lists... Done\nCalculating upgrade... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded."
	case "install":
		var installed []string
		for _, pkg := range args[1:] {
			if strings.HasPrefix(pkg, "-") {
				continue
			}
			state.Packages[pkg] = true
			installed = append(installed, pkg)
			switch pkg {
			case "nginx":
				state.Services["nginx"] = SimService{Active: true, Enabled: true, Description: "A high performance web server and a reverse proxy server"}
			case "docker.io", "docker-ce":
				state.Services["docker"] = SimService{Active: true, Enabled: true, Description: "Docker Application Container Engine"}
			case "postgresql":
				state.Services["postgresql"] = SimService{Active: true, Enabled: true, Description: "PostgreSQL RDBMS"}
			case "redis-server":
				state.Services["redis-server"] = SimService{Active: true, Enabled: true, Description: "Advanced key-value store"}
			case "fail2ban":
				state.Services["fail2ban"] = SimService{Active: true, Enabled: true, Description: "Fail2Ban Service"}
			case "zfsutils-linux":
				state.Packages["zfsutils-linux"] = true
			}
		}
		return "Reading package lists... Done\nBuilding dependency tree... Done\n" + strings.Join(installed, " ") + " is already the newest version or has been installed."
	case "remove", "purge":
		for _, pkg := range args[1:] {
			delete(state.Packages, pkg)
		}
		return "Reading package lists... Done\nRemoving packages... Done"
	default:
		return "apt: unsupported subcommand in this lab"
	}
}

func simSystemctl(state *SimState, args []string) string {
	if len(args) == 0 {
		return "systemctl: missing command"
	}
	action := args[0]
	name := ""
	for _, a := range args[1:] {
		if !strings.HasPrefix(a, "-") {
			name = a
		}
	}
	if action == "daemon-reload" {
		state.Automation["daemon_reloaded"] = "true"
		return ""
	}
	if action == "list-units" || action == "list-unit-files" {
		var lines []string
		for n, s := range state.Services {
			status := "inactive"
			if s.Active {
				status = "active"
			}
			lines = append(lines, fmt.Sprintf("%-24s loaded %s running", n+".service", status))
		}
		sort.Strings(lines)
		return strings.Join(lines, "\n")
	}
	if name == "" {
		return "systemctl: missing unit name"
	}
	name = strings.TrimSuffix(name, ".service")
	svc, exists := state.Services[name]
	if !exists {
		// A unit file written by the learner creates the service.
		if f, ok := state.Files["/etc/systemd/system/"+name+".service"]; ok && f.Content != "" {
			svc = SimService{Active: false, Enabled: false, Description: "Academy lab unit " + name}
			exists = true
		} else {
			return fmt.Sprintf("Unit %s.service could not be found.", name)
		}
	}
	switch action {
	case "start", "restart", "reload":
		svc.Active = true
	case "stop":
		svc.Active = false
	case "enable":
		svc.Enabled = true
		if len(args) > 2 && args[1] == "--now" {
			svc.Active = true
		}
	case "disable":
		svc.Enabled = false
	case "status":
		if !svc.Active {
			return fmt.Sprintf("● %s.service - %s\n     Loaded: loaded (/etc/systemd/system/%s.service; %s)\n     Active: inactive (dead)",
				name, svc.Description, name, enabledWord(svc.Enabled))
		}
		return fmt.Sprintf("● %s.service - %s\n     Loaded: loaded (/etc/systemd/system/%s.service; %s)\n     Active: active (running) since Sat 2026-12-10 11:00:00 UTC; 1h ago\n   Main PID: 1420 (exec)\n      Tasks: 1 (limit: 4557)\n     Memory: 4.2M",
			name, svc.Description, name, enabledWord(svc.Enabled))
	default:
		return "systemctl: unsupported action in this lab"
	}
	state.Services[name] = svc
	return ""
}

func enabledWord(enabled bool) string {
	if enabled {
		return "enabled"
	}
	return "disabled"
}

func simJournalctl(state *SimState, args []string) string {
	unit := ""
	for i, a := range args {
		if (a == "-u" || a == "--unit") && i+1 < len(args) {
			unit = args[i+1]
		}
	}
	if unit != "" {
		svc, ok := state.Services[unit]
		if !ok {
			return "-- No entries --"
		}
		stateWord := "Started"
		if !svc.Active {
			stateWord = "Stopped"
		}
		return fmt.Sprintf("Dec 10 11:00:00 %s systemd[1]: %s %s.service - %s.", state.Hostname, stateWord, unit, svc.Description)
	}
	return "Dec 10 11:00:00 lab-node systemd[1]: Started OpenBSD Secure Shell server.\nDec 10 11:01:12 lab-node sshd[820]: Server listening on 0.0.0.0 port 22."
}

func simUFW(state *SimState, args []string) string {
	if len(args) == 0 {
		return "usage: ufw allow|deny|status|enable|disable"
	}
	switch args[0] {
	case "allow", "deny":
		action := args[0]
		port := ""
		proto := "tcp"
		for _, a := range args[1:] {
			if strings.HasPrefix(a, "from") || strings.HasPrefix(a, "to") {
				continue
			}
			parts := strings.SplitN(a, "/", 2)
			port = parts[0]
			if len(parts) == 2 {
				proto = parts[1]
			}
		}
		if port == "" {
			return "ERROR: missing port"
		}
		for i, rule := range state.Firewall {
			if rule.Port == port && rule.Protocol == proto {
				state.Firewall[i].Action = action
				return fmt.Sprintf("Rule updated: %s %s/%s", action, port, proto)
			}
		}
		state.Firewall = append(state.Firewall, SimFirewallRule{Port: port, Protocol: proto, Action: action, From: "Anywhere"})
		return fmt.Sprintf("Rule added: %s %s/%s", action, port, proto)
	case "status":
		if len(state.Firewall) == 0 {
			return "Status: inactive"
		}
		var lines []string
		lines = append(lines, "Status: active", "", "     To                         Action      From", "     --                         ------      ----")
		for _, r := range state.Firewall {
			lines = append(lines, fmt.Sprintf("     %s/%s                     %s     %s", r.Port, r.Protocol, r.Action, r.From))
		}
		return strings.Join(lines, "\n")
	case "enable", "disable":
		return "Firewall is active and enabled on system startup"
	}
	return "usage: ufw allow|deny|status|enable|disable"
}

func simNFT(state *SimState) string {
	var lines []string
	lines = append(lines, "table inet filter {")
	for _, r := range state.Firewall {
		lines = append(lines, fmt.Sprintf("\t%s %s %s", r.Action, r.Protocol, r.Port))
	}
	lines = append(lines, "}")
	return strings.Join(lines, "\n")
}

func simIP(state *SimState, args []string) string {
	if len(args) > 0 && args[0] == "netns" {
		name := ""
		if len(args) > 2 {
			name = args[2]
		}
		switch {
		case len(args) > 1 && args[1] == "add" && name != "":
			state.Automation["netns:"+name] = "true"
			return ""
		case len(args) > 1 && args[1] == "del" && name != "":
			delete(state.Automation, "netns:"+name)
			return ""
		case len(args) > 1 && (args[1] == "list" || args[1] == "show"):
			var names []string
			for key := range state.Automation {
				if strings.HasPrefix(key, "netns:") {
					names = append(names, strings.TrimPrefix(key, "netns:"))
				}
			}
			sort.Strings(names)
			return strings.Join(names, "\n")
		}
		return ""
	}
	if len(args) > 0 && args[0] == "addr" {
		return "1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP\n    link/ether 52:54:00:12:34:56 brd ff:ff:ff:ff:ff:ff\n    inet 10.10.0.2/24 brd 10.10.0.255 scope global eth0"
	}
	if len(args) > 0 && args[0] == "route" {
		return "default via 10.10.0.1 dev eth0 proto static\n10.10.0.0/24 dev eth0 proto kernel scope link src 10.10.0.2"
	}
	return "usage: ip addr|route"
}

func simSS(state *SimState) string {
	lines := []string{"Netid State  Local Address:Port   Process"}
	lines = append(lines, "tcp   LISTEN 0.0.0.0:22           users:((\"sshd\",pid=812,fd=3))")
	if state.Services["nginx"].Active {
		lines = append(lines, "tcp   LISTEN 0.0.0.0:80           users:((\"nginx\",pid=1420,fd=6))")
	}
	if state.Services["postgresql"].Active {
		lines = append(lines, "tcp   LISTEN 127.0.0.1:5432      users:((\"postgres\",pid=1500,fd=5))")
	}
	return strings.Join(lines, "\n")
}

func simDocker(state *SimState, args []string) string {
	if len(args) == 0 {
		return "Usage: docker [OPTIONS] COMMAND"
	}
	if _, ok := state.Services["docker"]; !ok {
		return "Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?"
	}
	switch args[0] {
	case "network":
		if len(args) < 2 {
			return "Usage: docker network COMMAND"
		}
		switch args[1] {
		case "create":
			name := ""
			for _, a := range args[2:] {
				if !strings.HasPrefix(a, "-") {
					name = a
				}
			}
			if name == "" {
				return "Error: network name is required"
			}
			state.Networks[name] = true
			return shortID(name)
		case "ls", "list":
			lines := []string{"NETWORK ID     NAME      DRIVER    SCOPE"}
			lines = append(lines, "bridge-id      bridge    bridge    local")
			for name := range state.Networks {
				lines = append(lines, fmt.Sprintf("%-14s %-9s bridge    local", shortID(name), name))
			}
			return strings.Join(lines, "\n")
		case "rm":
			if len(args) > 2 {
				delete(state.Networks, args[2])
			}
			return ""
		}
		return "docker network: unsupported subcommand in this lab"
	case "ps":
		lines := []string{"CONTAINER ID   IMAGE     STATUS          PORTS                   NAMES"}
		for name, ctr := range state.Containers {
			status := "Exited (0) 2 minutes ago"
			if ctr.Running {
				status = "Up 5 minutes"
			}
			lines = append(lines, fmt.Sprintf("%-14s %-9s %-15s %-23s %s", shortID(name), ctr.Image, status, ctr.Ports, name))
		}
		return strings.Join(lines, "\n")
	case "images":
		lines := []string{"REPOSITORY   TAG       IMAGE ID       CREATED          SIZE"}
		for image := range state.Images {
			lines = append(lines, fmt.Sprintf("%-12s latest    %s   2 hours ago      142MB", image, shortID(image)))
		}
		return strings.Join(lines, "\n")
	case "run":
		return simDockerRun(state, args[1:])
	case "stop", "rm", "start":
		name := ""
		for _, a := range args[1:] {
			if !strings.HasPrefix(a, "-") {
				name = a
			}
		}
		ctr, ok := state.Containers[name]
		if !ok {
			return fmt.Sprintf("Error response from daemon: No such container: %s", name)
		}
		switch args[0] {
		case "stop":
			ctr.Running = false
		case "start":
			ctr.Running = true
		case "rm":
			delete(state.Containers, name)
		}
		state.Containers[name] = ctr
		return name
	case "build":
		state.Images["academy-app:latest"] = true
		return "Successfully built academy-app\nSuccessfully tagged academy-app:latest"
	case "logs":
		return "Starting application...\nListening on :8080\nGET /health 200 1ms"
	case "exec", "inspect", "version":
		if args[0] == "version" {
			return "Docker version 27.3.1, build ce12230"
		}
		return "[]"
	default:
		return "docker: unsupported subcommand in this lab"
	}
}

func simDockerRun(state *SimState, args []string) string {
	name := ""
	image := ""
	ports := ""
	detach := false
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch {
		case a == "-d" || a == "--detach":
			detach = true
		case a == "--name" && i+1 < len(args):
			name = args[i+1]
			i++
		case a == "-p" && i+1 < len(args):
			ports = args[i+1]
			i++
		case strings.HasPrefix(a, "-"):
			// skip other flags and their values conservatively
		default:
			if image == "" {
				image = a
			}
		}
	}
	if image == "" {
		return "docker: \"docker run\" requires at least 1 argument."
	}
	if name == "" {
		name = "container_" + shortID(image)
	}
	state.Images[image] = true
	state.Containers[name] = SimContainer{Image: image, Running: true, Ports: ports}
	if detach {
		return name
	}
	return ""
}

func simKubectl(state *SimState, args []string) string {
	if len(args) == 0 {
		return "kubectl controls the Kubernetes cluster manager."
	}
	namespace := "default"
	var filtered []string
	for i := 0; i < len(args); i++ {
		if (args[i] == "-n" || args[i] == "--namespace") && i+1 < len(args) {
			namespace = args[i+1]
			i++
			continue
		}
		filtered = append(filtered, args[i])
	}
	if len(filtered) == 0 {
		return ""
	}
	switch filtered[0] {
	case "get":
		if len(filtered) < 2 {
			return "error: you must specify the type of resource to get"
		}
		return simKubectlGet(state, filtered[1], namespace)
	case "create":
		return simKubectlCreate(state, filtered[1:], namespace)
	case "apply":
		return simKubectlApply(state, filtered[1:], namespace)
	case "delete":
		return simKubectlDelete(state, filtered[1:], namespace)
	case "describe":
		if len(filtered) >= 3 {
			key := namespace + "/" + filtered[2]
			if pod, ok := state.KubePods[key]; ok {
				return fmt.Sprintf("Name:             %s\nNamespace:        %s\nStatus:           %s\nImage:            %s\nRestart Count:    %d", pod.Name, pod.Namespace, pod.Phase, pod.Image, pod.Restarts)
			}
		}
		return "Error from server (NotFound): resource not found"
	case "scale":
		return simKubectlScale(state, filtered[1:], namespace)
	case "rollout":
		return "deployment \"web\" successfully rolled out"
	case "top":
		return "NAME   CPU(cores)   MEMORY(bytes)\nlab-node   38m          512Mi"
	default:
		return "kubectl: unsupported subcommand in this lab"
	}
}

func simKubectlGet(state *SimState, kind, namespace string) string {
	switch kind {
	case "pods", "pod", "po":
		lines := []string{"NAME                     READY   STATUS    RESTARTS   AGE"}
		var keys []string
		for key, pod := range state.KubePods {
			if pod.Namespace == namespace {
				keys = append(keys, key)
			}
		}
		sort.Strings(keys)
		for _, key := range keys {
			pod := state.KubePods[key]
			ready := "0/1"
			if pod.Phase == "Running" {
				ready = "1/1"
			}
			lines = append(lines, fmt.Sprintf("%-24s %-7s %-9s %-10d 5m", pod.Name, ready, pod.Phase, pod.Restarts))
		}
		return strings.Join(lines, "\n")
	case "deployments", "deployment", "deploy":
		lines := []string{"NAME    READY   UP-TO-DATE   AVAILABLE   AGE"}
		for _, dep := range state.KubeDeployments {
			if dep.Namespace == namespace {
				lines = append(lines, fmt.Sprintf("%-7s %d/%d     %d            %d           5m", dep.Name, dep.Ready, dep.Replicas, dep.Replicas, dep.Ready))
			}
		}
		return strings.Join(lines, "\n")
	case "services", "svc":
		lines := []string{"NAME         TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)   AGE"}
		for _, svc := range state.KubeServices {
			if svc.Namespace == namespace {
				lines = append(lines, fmt.Sprintf("%-12s %-11s %-15s <none>        %s   5m", svc.Name, svc.Type, svc.ClusterIP, svc.Ports))
			}
		}
		return strings.Join(lines, "\n")
	case "nodes", "node", "no":
		lines := []string{"NAME       STATUS   ROLES                  AGE   VERSION"}
		for _, node := range state.KubeNodes {
			lines = append(lines, fmt.Sprintf("%-10s %-8s %-22s 10m   v1.31.0+k3s1", node.Name, node.Status, node.Roles))
		}
		return strings.Join(lines, "\n")
	case "namespaces", "ns":
		return "NAME              STATUS   AGE\ndefault           Active   10m\nkube-system       Active   10m\n"
	case "all":
		return simKubectlGet(state, "pods", namespace) + "\n\n" + simKubectlGet(state, "services", namespace)
	default:
		return "error: the server doesn't have a resource type \"" + kind + "\""
	}
}

func simKubectlCreate(state *SimState, args []string, namespace string) string {
	if len(args) == 0 {
		return "error: missing resource"
	}
	switch args[0] {
	case "deployment":
		name := ""
		image := "nginx"
		replicas := 1
		for i := 1; i < len(args); i++ {
			switch {
			case args[i] == "--image" && i+1 < len(args):
				image = args[i+1]
				i++
			case strings.HasPrefix(args[i], "--image="):
				image = strings.TrimPrefix(args[i], "--image=")
			case args[i] == "--replicas" && i+1 < len(args):
				replicas, _ = strconv.Atoi(args[i+1])
				i++
			case strings.HasPrefix(args[i], "--replicas="):
				replicas, _ = strconv.Atoi(strings.TrimPrefix(args[i], "--replicas="))
			case !strings.HasPrefix(args[i], "-"):
				name = args[i]
			}
		}
		if name == "" {
			return "error: name is required"
		}
		state.KubeDeployments[namespace+"/"+name] = SimKubeDeployment{Namespace: namespace, Name: name, Replicas: replicas, Ready: replicas, Image: image}
		for i := 1; i <= replicas; i++ {
			podName := fmt.Sprintf("%s-%d", name, i)
			state.KubePods[namespace+"/"+podName] = SimKubePod{Namespace: namespace, Name: podName, Phase: "Running", Image: image}
		}
		return "deployment.apps/" + name + " created"
	case "namespace", "ns":
		name := ""
		for _, a := range args[1:] {
			if !strings.HasPrefix(a, "-") {
				name = a
			}
		}
		return "namespace/" + name + " created"
	case "service":
		return "service created"
	default:
		return "error: unsupported create kind"
	}
}

func simKubectlApply(state *SimState, args []string, namespace string) string {
	file := ""
	for i := 0; i < len(args); i++ {
		if args[i] == "-f" && i+1 < len(args) {
			file = args[i+1]
			i++
		}
	}
	if file == "" {
		return "error: must specify -f"
	}
	f, ok := state.Files[state.resolve(file)]
	if !ok {
		return fmt.Sprintf("error: the path %q does not exist", file)
	}
	content := f.Content
	name := yamlField(content, "name")
	kind := yamlField(content, "kind")
	if name == "" {
		name = "academy-app"
	}
	if kind == "" {
		kind = "Deployment"
	}
	switch strings.ToLower(kind) {
	case "pod":
		state.KubePods[namespace+"/"+name] = SimKubePod{Namespace: namespace, Name: name, Phase: "Running", Image: yamlField(content, "image")}
	case "deployment":
		replicas := 1
		if r := yamlField(content, "replicas"); r != "" {
			replicas, _ = strconv.Atoi(r)
		}
		state.KubeDeployments[namespace+"/"+name] = SimKubeDeployment{Namespace: namespace, Name: name, Replicas: replicas, Ready: replicas, Image: yamlField(content, "image")}
		for i := 1; i <= replicas; i++ {
			podName := fmt.Sprintf("%s-%d", name, i)
			state.KubePods[namespace+"/"+podName] = SimKubePod{Namespace: namespace, Name: podName, Phase: "Running", Image: yamlField(content, "image")}
		}
	case "service":
		state.KubeServices[namespace+"/"+name] = SimKubeService{Namespace: namespace, Name: name, Type: "ClusterIP", ClusterIP: "10.43.0.10", Ports: "80/TCP"}
	case "namespace":
		namespace = name
	default:
		return "error: unsupported kind " + kind
	}
	return strings.ToLower(kind) + ".apps/" + name + " configured"
}

func yamlField(content, key string) string {
	lines := strings.Split(content, "\n")
	for _, line := range lines {
		trimmed := strings.TrimSpace(line)
		if strings.HasPrefix(trimmed, key+":") {
			return strings.TrimSpace(strings.TrimPrefix(trimmed, key+":"))
		}
	}
	return ""
}

func simKubectlDelete(state *SimState, args []string, namespace string) string {
	if len(args) < 2 {
		return "error: resource name is required"
	}
	kind, name := args[0], args[1]
	switch kind {
	case "pod", "pods", "po":
		delete(state.KubePods, namespace+"/"+name)
		return "pod \"" + name + "\" deleted"
	case "deployment", "deployments", "deploy":
		delete(state.KubeDeployments, namespace+"/"+name)
		for key, pod := range state.KubePods {
			if strings.HasPrefix(pod.Name, name+"-") {
				delete(state.KubePods, key)
			}
		}
		return "deployment.apps \"" + name + "\" deleted"
	case "service", "services", "svc":
		delete(state.KubeServices, namespace+"/"+name)
		return "service \"" + name + "\" deleted"
	}
	return "error: unsupported delete kind"
}

func simKubectlScale(state *SimState, args []string, namespace string) string {
	replicas := 1
	name := ""
	kind := "deployment"
	for i, a := range args {
		switch {
		case a == "--replicas" && i+1 < len(args):
			replicas, _ = strconv.Atoi(args[i+1])
		case strings.HasPrefix(a, "--replicas="):
			replicas, _ = strconv.Atoi(strings.TrimPrefix(a, "--replicas="))
		case !strings.HasPrefix(a, "-"):
			if kind == "deployment" && i == 0 {
				kind = a
			} else if i > 0 {
				name = a
			}
		}
	}
	if name == "" {
		return "error: name is required"
	}
	key := namespace + "/" + name
	dep, ok := state.KubeDeployments[key]
	if !ok {
		return "Error from server (NotFound): deployments.apps \"" + name + "\" not found"
	}
	dep.Replicas = replicas
	dep.Ready = replicas
	state.KubeDeployments[key] = dep
	for podKey, pod := range state.KubePods {
		if strings.HasPrefix(pod.Name, name+"-") {
			delete(state.KubePods, podKey)
		}
	}
	for i := 1; i <= replicas; i++ {
		podName := fmt.Sprintf("%s-%d", name, i)
		state.KubePods[namespace+"/"+podName] = SimKubePod{Namespace: namespace, Name: podName, Phase: "Running", Image: dep.Image}
	}
	return "deployment.apps/" + name + " scaled"
}

func simZpool(state *SimState, args []string) string {
	if len(args) == 0 {
		return "usage: zpool create|status|list|destroy"
	}
	switch args[0] {
	case "create":
		if len(args) < 3 {
			return "usage: zpool create <name> <layout> <disk...>"
		}
		name := args[1]
		layout := args[2]
		disks := args[3:]
		if _, ok := state.ZFSPools[name]; ok {
			return fmt.Sprintf("cannot create '%s': pool already exists", name)
		}
		state.ZFSPools[name] = SimZFSPool{Name: name, Layout: layout, Status: "ONLINE", Disks: disks, Size: "99.5G"}
		state.ZFSDatasets[name] = SimZFSDataset{Name: name, Pool: name, Mountpoint: "/" + name, Compression: "off", Used: "96K"}
		return "created " + name
	case "status":
		var lines []string
		for _, pool := range state.ZFSPools {
			lines = append(lines, fmt.Sprintf("  pool: %s\n state: %s\nconfig:\n\n\tNAME        STATE     READ WRITE CKSUM\n\t%s          %s         0     0     0", pool.Name, pool.Status, pool.Name, pool.Status))
			for _, d := range pool.Disks {
				lines = append(lines, fmt.Sprintf("\t  %s       ONLINE       0     0     0", d))
			}
		}
		if len(lines) == 0 {
			return "no pools available"
		}
		return strings.Join(lines, "\n")
	case "list":
		lines := []string{"NAME   SIZE  ALLOC   FREE  CKPOINT  EXPANDSZ   FRAG    CAP  DEDUP    HEALTH  ALTROOT"}
		for _, pool := range state.ZFSPools {
			lines = append(lines, fmt.Sprintf("%-6s 99.5G  1.2G  98.3G        -         -     0%%     1%%  1.00x    %s  -", pool.Name, pool.Status))
		}
		return strings.Join(lines, "\n")
	case "destroy":
		if len(args) < 2 {
			return "usage: zpool destroy <name>"
		}
		delete(state.ZFSPools, args[1])
		for name, ds := range state.ZFSDatasets {
			if ds.Pool == args[1] {
				delete(state.ZFSDatasets, name)
			}
		}
		return ""
	case "offline", "online":
		if len(args) < 2 {
			return "usage: zpool " + args[0] + " <pool> [device]"
		}
		pool, ok := state.ZFSPools[args[1]]
		if !ok {
			return fmt.Sprintf("cannot open '%s': no such pool", args[1])
		}
		if args[0] == "offline" {
			pool.Status = "DEGRADED"
		} else {
			pool.Status = "ONLINE"
		}
		state.ZFSPools[args[1]] = pool
		return ""
	case "import":
		return "pool imported"
	case "scrub":
		return "scrub started"
	}
	return "zpool: unsupported subcommand in this lab"
}

func simZFS(state *SimState, args []string) string {
	if len(args) == 0 {
		return "usage: zfs list|create|destroy|snapshot|set"
	}
	switch args[0] {
	case "list":
		lines := []string{"NAME        USED  AVAIL  REFER  MOUNTPOINT"}
		for _, ds := range state.ZFSDatasets {
			lines = append(lines, fmt.Sprintf("%-11s %-5s 98.3G   %-5s  %s", ds.Name, ds.Used, "96K", ds.Mountpoint))
		}
		return strings.Join(lines, "\n")
	case "create":
		if len(args) < 2 {
			return "usage: zfs create <dataset>"
		}
		name := args[1]
		pool := strings.SplitN(name, "/", 2)[0]
		if _, ok := state.ZFSPools[pool]; !ok {
			return fmt.Sprintf("cannot create '%s': parent does not exist", name)
		}
		state.ZFSDatasets[name] = SimZFSDataset{Name: name, Pool: pool, Mountpoint: "/" + name, Compression: "lz4", Used: "96K"}
		return ""
	case "snapshot":
		if len(args) < 2 {
			return "usage: zfs snapshot <dataset>@<name>"
		}
		state.Automation["snapshot:"+args[1]] = "true"
		return ""
	case "destroy":
		if len(args) >= 2 {
			delete(state.ZFSDatasets, args[1])
		}
		return ""
	case "set":
		return ""
	case "get":
		return "NAME  PROPERTY  VALUE  SOURCE"
	}
	return "zfs: unsupported subcommand in this lab"
}

func simLsblk(state *SimState) string {
	lines := []string{"NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS"}
	i := 0
	for _, disk := range state.Disks {
		lines = append(lines, fmt.Sprintf("%-6s   8:%d   0 %-4s  0 disk", disk.Name, i, disk.Size))
		i++
	}
	return strings.Join(lines, "\n")
}

func simSysctl(state *SimState, args []string) string {
	if len(args) == 0 {
		return "usage: sysctl [-w] key[=value]"
	}
	if args[0] == "-w" && len(args) > 1 {
		for _, a := range args[1:] {
			parts := strings.SplitN(a, "=", 2)
			if len(parts) == 2 {
				state.Sysctl[strings.TrimSpace(parts[0])] = strings.TrimSpace(parts[1])
				return parts[0] + " = " + parts[1]
			}
		}
	}
	key := args[0]
	if v, ok := state.Sysctl[key]; ok {
		return key + " = " + v
	}
	return "sysctl: cannot stat /proc/sys/" + strings.ReplaceAll(key, ".", "/") + ": No such file or directory"
}

func simAcademy(state *SimState, args []string) string {
	if len(args) >= 2 && args[0] == "answer" {
		state.Answers[args[1]] = strings.Join(args[2:], " ")
		return "answer recorded"
	}
	if len(args) >= 1 && args[0] == "state" {
		return "Academy lab state is available to the grading engine."
	}
	return "usage: academy answer <task-slug> <value> | academy state"
}

func simTerraform(state *SimState, args []string) string {
	if len(args) == 0 {
		return "Usage: terraform [global options] <subcommand>"
	}
	switch args[0] {
	case "init":
		state.Terraform["initialized"] = true
		return "Terraform has been successfully initialized!"
	case "plan":
		state.Terraform["planned"] = true
		return "Plan: 3 to add, 0 to change, 0 to destroy."
	case "apply":
		state.Terraform["applied"] = true
		return "Apply complete! Resources: 3 added, 0 changed, 0 destroyed."
	case "destroy":
		state.Terraform["applied"] = false
		return "Destroy complete! Resources: 3 destroyed."
	case "state":
		return "No state resources."
	case "fmt", "validate":
		return "Success! The configuration is valid."
	}
	return "terraform: unsupported subcommand in this lab"
}

func simAnsible(state *SimState, args []string) string {
	if len(args) > 0 && args[0] == "--version" {
		return "ansible [core 2.17.4]"
	}
	state.Ansible["last_run"] = true
	return "PLAY [Configure Ubuntu servers] ********************************\n\nTASK [Gathering Facts] *****************************************\nok: [lab-node]\n\nPLAY RECAP *****************************************************\nlab-node : ok=3 changed=1 unreachable=0 failed=0 skipped=0"
}

func simPVESh(state *SimState, args []string) string {
	path := ""
	for _, a := range args {
		if strings.HasPrefix(a, "/") {
			path = a
		}
	}
	switch {
	case strings.HasPrefix(path, "/nodes"):
		var lines []string
		for name, node := range state.PVENodes {
			lines = append(lines, fmt.Sprintf("{\"node\":\"%s\",\"status\":\"%s\",\"maxcpu\":%d,\"maxmem\":%d}", name, node.Status, node.CPU, node.Memory*1024*1024))
		}
		return "[" + strings.Join(lines, ",") + "]"
	case strings.HasPrefix(path, "/storage"):
		return "[{\"storage\":\"local\",\"type\":\"dir\",\"active\":1},{\"storage\":\"tank\",\"type\":\"zfspool\",\"active\":1}]"
	case strings.HasPrefix(path, "/cluster"):
		return "{\"name\":\"academy-cluster\",\"nodes\":1,\"quorate\":1}"
	}
	return "{}"
}

func simQM(state *SimState, args []string) string {
	if len(args) == 0 {
		return "usage: qm list|create|start|stop|snapshot|migrate"
	}
	switch args[0] {
	case "list":
		return "      VMID NAME                 STATUS     MEM(MB)    BOOTDISK(GB) PID\n       100 ubuntu-template      running    2048               10  1204"
	case "create":
		return "create full VM 101"
	case "start", "stop", "snapshot", "migrate":
		return "task started: UPID:pve-lab:0000" + args[0]
	case "status":
		return "status: running"
	}
	return "qm: unsupported subcommand in this lab"
}

func simPCT(state *SimState, args []string) string {
	if len(args) == 0 {
		return "usage: pct list|create|start|stop"
	}
	switch args[0] {
	case "list":
		return "VMID       Status     Lock         Name\n100        running                 ubuntu-template"
	case "create":
		return "100"
	}
	return "pct: unsupported subcommand in this lab"
}

func shellHelp() string {
	return strings.Join([]string{
		"Nevatal Academy interactive lab shell",
		"",
		"The shell is isolated: every change is applied to this lab's private",
		"state and verified by the grading engine. Common commands:",
		"",
		"  ls, cd, pwd, cat, mkdir, touch, cp, mv, rm, chmod, chown",
		"  useradd, usermod, apt install, systemctl, journalctl, ufw",
		"  ip addr, ss, ping, sysctl, crontab, docker, kubectl, zfs, zpool",
		"  pvesh, qm, pct, terraform, ansible, academy answer <task> <value>",
		"  echo text > /path/to/file writes a file",
		"",
		"Type `help` at any time. Nothing here reaches the host hypervisor.",
	}, "\n")
}

func shortID(s string) string {
	clean := strings.NewReplacer("/", "", ":", "", " ", "").Replace(s)
	if len(clean) > 12 {
		return clean[:12]
	}
	return clean
}

// MarshalState serializes a state document, tolerating nil maps.
func MarshalState(state SimState) string {
	b, err := json.Marshal(state)
	if err != nil {
		return "{}"
	}
	return string(b)
}

// UnmarshalState decodes a persisted state document.
func UnmarshalState(raw string) SimState {
	var state SimState
	if raw != "" {
		_ = json.Unmarshal([]byte(raw), &state)
	}
	state.EnsureInit()
	return state
}

// Diagnostic is a safe, read-only observation for the AI tutor.
type Diagnostic struct {
	Category string `json:"category"`
	Severity string `json:"severity"`
	Summary  string `json:"summary"`
	Detail   string `json:"detail,omitempty"`
}

// Diagnostics inspects the simulated state without executing user commands.
func Diagnostics(state SimState) []Diagnostic {
	state.EnsureInit()
	var out []Diagnostic
	for name, svc := range state.Services {
		if !svc.Active {
			out = append(out, Diagnostic{Category: "service", Severity: "warning",
				Summary: fmt.Sprintf("Service %s is inactive", name),
				Detail:  "Start it with `sudo systemctl start " + name + "` and enable it with `sudo systemctl enable " + name + "`."})
		}
	}
	for _, rule := range state.Firewall {
		if rule.Action == "deny" && (rule.Port == "22" || rule.Port == "80" || rule.Port == "443") {
			out = append(out, Diagnostic{Category: "firewall", Severity: "warning",
				Summary: fmt.Sprintf("Port %s is denied by the firewall", rule.Port),
				Detail:  "Verify whether this deny rule is intentional; it can block the lab service check."})
		}
	}
	for name, pool := range state.ZFSPools {
		if !strings.EqualFold(pool.Status, "ONLINE") {
			out = append(out, Diagnostic{Category: "storage", Severity: "error",
				Summary: fmt.Sprintf("ZFS pool %s is %s", name, pool.Status),
				Detail:  "Inspect `zpool status " + name + "` before replacing a disk."})
		}
	}
	for _, dep := range state.KubeDeployments {
		if dep.Ready < dep.Replicas {
			out = append(out, Diagnostic{Category: "kubernetes", Severity: "warning",
				Summary: fmt.Sprintf("Deployment %s/%s has %d/%d ready replicas", dep.Namespace, dep.Name, dep.Ready, dep.Replicas),
				Detail:  "Inspect pod events and image pull errors with `kubectl describe pod`."})
		}
	}
	if len(out) == 0 {
		out = append(out, Diagnostic{Category: "system", Severity: "info", Summary: "No failed services, degraded pools or unready deployments detected."})
	}
	return out
}

func regexpMatch(pattern, s string) (bool, error) {
	re, err := regexp.Compile(pattern)
	if err != nil {
		return false, err
	}
	return re.MatchString(s), nil
}
