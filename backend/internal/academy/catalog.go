package academy

// CatalogData is the complete seed content for the Academy. The seeder is
// idempotent: definitions are matched by slug, so upgrades add new lessons and
// labs without duplicating existing progress.
type CatalogData struct {
	Schools []CatalogSchool
}

type CatalogSchool struct {
	Slug        string
	Name        string
	Subject     string
	Description string
	Icon        string
	Color       string
	Position    int
	Paths       []CatalogPath
	Courses     []CatalogCourse
}

type CatalogPath struct {
	Slug           string
	Name           string
	Description    string
	Difficulty     string
	EstimatedHours float64
	CourseSlugs    []string
}

type CatalogCourse struct {
	Slug                string
	Title               string
	Summary             string
	Difficulty          string
	Technology          string
	EstimatedHours      float64
	Capstone            bool
	Prerequisites       []string
	Modules             []string
	Labs                []CatalogLab
	PracticalAssessment bool
}

type CatalogLab struct {
	Slug               string
	Title              string
	Summary            string
	Instructions       string
	LabType            string
	Environment        string
	Mode               string
	Template           string
	CPU                int
	MemoryMB           int
	DiskGB             int
	DurationMinutes    int
	IdleTimeoutMinutes int
	Hints              []string
	Tasks              []CatalogTask
	InitScript         string
}

type CatalogTask struct {
	Slug             string
	Title            string
	Instructions     string
	VerificationType string
	Expected         map[string]any
	Points           int
	Hint             string
}

// Catalog returns every seeded school, course, lab and assessment.
func Catalog() CatalogData {
	return CatalogData{Schools: []CatalogSchool{
		linuxSchool(),
		virtualizationSchool(),
		devopsSchool(),
		kubernetesSchool(),
		networkSchool(),
		storageSchool(),
		securitySchool(),
		sreSchool(),
		specializationSchool(),
		capstoneSchool(),
	}}
}

// ---- Helpers ----

func course(slug, title, technology, difficulty, summary string, hours float64, modules []string) CatalogCourse {
	return CatalogCourse{
		Slug:           slug,
		Title:          title,
		Summary:        summary,
		Difficulty:     difficulty,
		Technology:     technology,
		EstimatedHours: hours,
		Modules:        modules,
	}
}

func (c CatalogCourse) withLabs(labs ...CatalogLab) CatalogCourse {
	c.Labs = labs
	if len(labs) > 0 {
		c.PracticalAssessment = true
	}
	return c
}

func (c CatalogCourse) withPrereqs(slugs ...string) CatalogCourse {
	c.Prerequisites = slugs
	return c
}

func lab(slug, title, summary, instructions, labType, environment string, tasks ...CatalogTask) CatalogLab {
	return CatalogLab{
		Slug:               slug,
		Title:              title,
		Summary:            summary,
		Instructions:       instructions,
		LabType:            labType,
		Environment:        environment,
		Mode:               "shared_simulation",
		Template:           environment + "-24.04-academy",
		CPU:                1,
		MemoryMB:           1024,
		DiskGB:             10,
		DurationMinutes:    120,
		IdleTimeoutMinutes: 20,
		Tasks:              tasks,
	}
}

func (l CatalogLab) withMode(mode string, cpu, memoryMB, diskGB int) CatalogLab {
	l.Mode = mode
	l.CPU = cpu
	l.MemoryMB = memoryMB
	l.DiskGB = diskGB
	return l
}

func (l CatalogLab) withHints(hints ...string) CatalogLab {
	l.Hints = hints
	return l
}

func (l CatalogLab) withInit(script string) CatalogLab {
	l.InitScript = script
	return l
}

func state(slug, title, instructions string, expected map[string]any, hint string) CatalogTask {
	return CatalogTask{Slug: slug, Title: title, Instructions: instructions, VerificationType: "state", Expected: expected, Points: 10, Hint: hint}
}

func answer(slug, title, instructions string, accepted []string, hint string) CatalogTask {
	return CatalogTask{Slug: slug, Title: title, Instructions: instructions, VerificationType: "answer",
		Expected: map[string]any{"accepted": accepted}, Points: 10, Hint: hint}
}

func fileTask(slug, title, instructions, path, contains, hint string) CatalogTask {
	return state(slug, title, instructions, map[string]any{"type": "file", "path": path, "contains": contains}, hint)
}

func modeTask(slug, title, instructions, path, mode, hint string) CatalogTask {
	return state(slug, title, instructions, map[string]any{"type": "file_mode", "path": path, "mode": mode}, hint)
}

func serviceTask(slug, title, instructions, name string, enabled bool, hint string) CatalogTask {
	return state(slug, title, instructions, map[string]any{"type": "service", "name": name, "active": true, "enabled": enabled}, hint)
}

// ---- Linux Engineering School ----

func linuxSchool() CatalogSchool {
	return CatalogSchool{
		Slug:        "linux-engineering",
		Name:        "Linux Engineering",
		Subject:     "Ubuntu, Debian, Linux internals and administration",
		Description: "Operate production Ubuntu and Debian systems: identity, permissions, systemd, packaging, storage, networking and performance.",
		Icon:        "terminal",
		Color:       "emerald",
		Position:    1,
		Paths: []CatalogPath{
			{Slug: "linux-administrator", Name: "Linux Administrator", Description: "From production server setup to reliable operations.", Difficulty: "intermediate", EstimatedHours: 70, CourseSlugs: []string{"advanced-ubuntu-linux-administration", "advanced-linux-internals"}},
			{Slug: "linux-network-engineer", Name: "Linux Network Engineer", Description: "Kernel networking, routing, firewalls and VPNs.", Difficulty: "advanced", EstimatedHours: 50, CourseSlugs: []string{"advanced-linux-networking", "enterprise-networking"}},
		},
		Courses: []CatalogCourse{
			course("advanced-ubuntu-linux-administration", "Advanced Ubuntu Linux Administration", "linux", "intermediate",
				"Build, secure and operate production Ubuntu servers with systemd, APT, storage, SSH and automation.",
				32, []string{
					"Ubuntu Server architecture and installation",
					"Linux filesystem hierarchy",
					"Users, groups and permission management",
					"Advanced file permissions, ACLs and capabilities",
					"Systemd services, targets and dependencies",
					"Process management and signals",
					"Kernel parameters and sysctl",
					"Package management with APT and dpkg",
					"Linux repositories and package pinning",
					"Environment variables and shell configuration",
					"Bash scripting and automation",
					"Cron and systemd timers",
					"Linux logging with journald and rsyslog",
					"Disk partitioning and filesystem management",
					"Mount points, fstab and UUIDs",
					"Swap and memory management",
					"SSH administration and key-based authentication",
					"Linux performance analysis",
					"Troubleshooting boot failures",
					"Kernel upgrades and recovery",
				}).withLabs(
				lab("lab-production-ubuntu-server", "Configure a Production Ubuntu Server", "Harden identity, install the web tier and expose only SSH.",
					"Create the deploy service account with sudo, install nginx, and allow SSH through the firewall.",
					"linux", "ubuntu",
					state("deploy-user", "Create the deploy user", "Create user `deploy` with a home directory, bash shell and membership in the sudo group.", map[string]any{"type": "user", "name": "deploy", "groups": []string{"sudo"}}, "`sudo useradd -m -s /bin/bash -G sudo deploy`"),
					state("nginx-installed", "Install and start nginx", "Install nginx and ensure the service is active and enabled at boot.", map[string]any{"type": "service", "name": "nginx", "active": true, "enabled": true}, "`sudo apt install nginx`, then check `systemctl status nginx`"),
					state("ssh-allowed", "Allow SSH", "Allow inbound TCP 22 in the host firewall.", map[string]any{"type": "firewall", "port": "22", "action": "allow"}, "`sudo ufw allow 22/tcp`"),
				).withHints("Start with identity, then packages, then network policy.", "`id deploy` and `systemctl status nginx` prove the first two tasks."),
				lab("lab-restricted-users", "Create Users with Restricted Privileges", "Separate routine operations from privilege escalation.",
					"Create an `ops` user and a narrowly scoped sudoers policy that only permits status checks.",
					"linux", "ubuntu",
					state("ops-user", "Create the ops user", "Create user `ops` with a home directory.", map[string]any{"type": "user", "name": "ops"}, "`sudo useradd -m ops`"),
					fileTask("sudoers-policy", "Write the scoped sudo policy", "Write `/etc/sudoers.d/ops` containing a rule that allows `ops` to run only `/usr/bin/systemctl status`.", "/etc/sudoers.d/ops", "NOPASSWD: /usr/bin/systemctl status", "`echo 'ops ALL=(ALL) NOPASSWD: /usr/bin/systemctl status' > /etc/sudoers.d/ops`"),
				),
				lab("lab-custom-systemd-service", "Build a Custom systemd Service", "Package a health check as a managed systemd unit.",
					"Write `/etc/systemd/system/healthcheck.service`, reload systemd, enable and start it.",
					"linux", "ubuntu",
					fileTask("unit-file", "Write the unit file", "The unit must contain an `ExecStart=` directive.", "/etc/systemd/system/healthcheck.service", "ExecStart=", "`echo '[Service]' > /etc/systemd/system/healthcheck.service` then add ExecStart"),
					state("service-running", "Enable and start the unit", "The `healthcheck` service is active and enabled.", map[string]any{"type": "service", "name": "healthcheck", "active": true, "enabled": true}, "`sudo systemctl daemon-reload && sudo systemctl enable --now healthcheck`"),
				),
				lab("lab-bash-maintenance", "Automate Maintenance with Bash", "Write an idempotent maintenance script.",
					"Create `/usr/local/bin/maintenance.sh` that starts with a bash shebang, updates packages and is executable only by root and its group.",
					"linux", "ubuntu",
					fileTask("script-created", "Write the maintenance script", "The script must contain `apt-get update`.", "/usr/local/bin/maintenance.sh", "apt-get update", "`echo '#!/bin/bash' > /usr/local/bin/maintenance.sh`"),
					modeTask("script-mode", "Restrict script permissions", "Set mode `750` on the script.", "/usr/local/bin/maintenance.sh", "750", "`sudo chmod 750 /usr/local/bin/maintenance.sh`"),
				),
				lab("lab-scheduled-backups", "Configure Scheduled Backup Jobs", "Schedule a nightly backup with cron.",
					"Create `/usr/local/bin/backup.sh` and `/etc/cron.d/backup` with a 02:00 daily schedule.",
					"linux", "ubuntu",
					fileTask("backup-script", "Write the backup script", "The script must contain `tar` and start with a shebang.", "/usr/local/bin/backup.sh", "tar", "`echo '#!/bin/bash\\ntar czf /var/backups/data.tgz /srv' > /usr/local/bin/backup.sh`"),
					fileTask("cron-entry", "Schedule the job", "The cron file must contain `0 2 * * *`.", "/etc/cron.d/backup", "0 2 * * *", "`echo '0 2 * * * root /usr/local/bin/backup.sh' > /etc/cron.d/backup`"),
				),
				lab("lab-diagnose-bottlenecks", "Diagnose CPU and Memory Bottlenecks", "Capture evidence before changing anything.",
					"Inspect load and memory, then write `/root/diagnosis.txt` with the load average and memory summary.",
					"linux", "ubuntu",
					fileTask("diagnosis-file", "Record the diagnosis", "`/root/diagnosis.txt` must contain `load average` and `Mem:`.", "/root/diagnosis.txt", "load average", "`uptime > /root/diagnosis.txt; free -h >> /root/diagnosis.txt`"),
					answer("first-step", "Choose the first probe", "Which read-only command shows per-process memory usage?", []string{"ps aux", "ps aux --sort=-%mem", "top", "htop"}, "Think about the process list sorted by memory."),
				),
				lab("lab-recover-fstab", "Recover a Server with a Broken fstab", "Repair a boot-blocking mount entry.",
					"A previous administrator added an invalid UUID to `/etc/fstab`. Replace it with the stable root UUID `UUID=academy-root`.",
					"linux", "ubuntu",
					fileTask("fstab-fixed", "Correct the fstab entry", "`/etc/fstab` must contain `UUID=academy-root`.", "/etc/fstab", "UUID=academy-root", "Inspect `/etc/fstab`, then rewrite the root entry."),
					state("bad-entry-removed", "Remove the invalid mount", "The file `/etc/fstab.broken` must no longer exist.", map[string]any{"type": "file_absent", "path": "/etc/fstab.broken"}, "`sudo rm /etc/fstab.broken`"),
				).withInit("echo 'UUID=deadbeef / ext4 defaults 0 1' > /etc/fstab\ncp /etc/fstab /etc/fstab.broken"),
				lab("lab-ssh-hardening", "Configure SSH Security and fail2ban", "Remove password and root login, then add brute-force protection.",
					"Disable root login and password authentication in sshd, install fail2ban and keep it running.",
					"linux", "security",
					fileTask("root-login-disabled", "Disable root login", "`/etc/ssh/sshd_config` must contain `PermitRootLogin no`.", "/etc/ssh/sshd_config", "PermitRootLogin no", "Edit the sshd configuration; the stock file allows root."),
					fileTask("password-auth-disabled", "Disable password authentication", "The file must contain `PasswordAuthentication no`.", "/etc/ssh/sshd_config", "PasswordAuthentication no", "Set the directive and restart sshd after validating the config."),
					state("fail2ban-active", "Run fail2ban", "The fail2ban service is active.", map[string]any{"type": "service", "name": "fail2ban", "active": true}, "`sudo apt install fail2ban`"),
				),
				lab("lab-failed-services", "Investigate Failed System Services", "Restore a web service and document the failure.",
					"nginx was stopped during an incident. Start it, and record the investigation in `/root/service-report.txt`.",
					"linux", "ubuntu",
					state("nginx-restored", "Restore nginx", "The nginx service is active.", map[string]any{"type": "service", "name": "nginx", "active": true}, "`sudo systemctl start nginx`"),
					fileTask("incident-report", "Write the service report", "`/root/service-report.txt` must mention `nginx`.", "/root/service-report.txt", "nginx", "`journalctl -u nginx --no-pager > /root/service-report.txt`"),
				).withInit("apt install nginx\nsystemctl stop nginx"),
				lab("lab-server-bootstrap", "Create a Reusable Server Initialization Script", "Codify the first ten minutes of a server's life.",
					"Create `/usr/local/bin/bootstrap.sh` that establishes the `deploy` user and is executable by root only.",
					"linux", "ubuntu",
					fileTask("bootstrap-script", "Write the bootstrap script", "The script must contain `useradd` and a bash shebang.", "/usr/local/bin/bootstrap.sh", "useradd", "`echo -e '#!/bin/bash\\nuseradd -m deploy' > /usr/local/bin/bootstrap.sh`"),
					modeTask("bootstrap-mode", "Protect the script", "Set mode `700`.", "/usr/local/bin/bootstrap.sh", "700", "`sudo chmod 700 /usr/local/bin/bootstrap.sh`"),
				),
			),
			course("advanced-linux-internals", "Advanced Linux Internals", "linux", "advanced",
				"Understand the kernel mechanisms behind containers, isolation, performance and memory pressure.",
				28, []string{
					"Linux kernel architecture", "Kernel modules", "Linux namespaces", "Control groups (cgroups v2)",
					"Process scheduling", "Virtual memory and paging", "Memory pressure and OOM killer",
					"Linux capabilities", "Seccomp and syscall filtering", "OverlayFS",
					"Linux boot process and initramfs", "eBPF fundamentals", "Tracing with strace",
					"Performance analysis with perf", "Hardware and device management", "udev and device discovery",
				}).withLabs(
				lab("lab-strace-inspection", "Inspect Process System Calls with strace", "Observe the syscalls behind a simple command.",
					"Run a traced command and save evidence containing an `execve` call to `/root/strace-report.txt`.",
					"linux", "ubuntu",
					fileTask("strace-evidence", "Capture the syscall trace", "`/root/strace-report.txt` must contain `execve`.", "/root/strace-report.txt", "execve", "`strace -f -o /root/strace-report.txt ls`"),
				),
				lab("lab-namespaces", "Create Isolated Namespaces", "Trace how containers get their own network view.",
					"Create a network namespace named `labns` and document the namespace workflow.",
					"linux", "ubuntu",
					state("namespace-created", "Create the network namespace", "Namespace `labns` must exist.", map[string]any{"type": "namespace", "name": "labns"}, "`sudo ip netns add labns` then `ip netns list`"),
					fileTask("namespace-notes", "Document the workflow", "`/root/namespace-report.txt` must contain `unshare`.", "/root/namespace-report.txt", "unshare", "`echo 'unshare --net ...' > /root/namespace-report.txt`"),
				),
				lab("lab-cgroup-limits", "Configure cgroup Resource Limits", "Bound a service with a systemd drop-in.",
					"Create a drop-in for nginx that limits memory to 512M and CPU quota to 50%.",
					"linux", "ubuntu",
					fileTask("memory-limit", "Set MemoryMax", "The drop-in must contain `MemoryMax=512M`.", "/etc/systemd/system/nginx.service.d/limits.conf", "MemoryMax=512M", "`mkdir -p` the drop-in directory, then write the file."),
					fileTask("cpu-limit", "Set CPUQuota", "The same drop-in must contain `CPUQuota=50%`.", "/etc/systemd/system/nginx.service.d/limits.conf", "CPUQuota=50%", "Append the CPU quota directive."),
				),
				lab("lab-oom-analysis", "Analyze an OOM Killer Incident", "Recognize memory pressure before it kills a workload.",
					"Investigate the kernel log and save a report mentioning `oom-kill`.",
					"linux", "ubuntu",
					fileTask("oom-report", "Write the OOM report", "`/root/oom-report.txt` must contain `oom-kill`.", "/root/oom-report.txt", "oom-kill", "`echo 'kernel: oom-kill:constraint=CONSTRAINT_NONE' > /root/oom-report.txt`"),
					answer("mitigation", "Choose a mitigation", "Which cgroup v2 knob caps a service's memory?", []string{"memory.max", "memory.max", "MemoryMax", "systemd MemoryMax"}, "It is set per service with a systemd drop-in."),
				),
				lab("lab-trace-fs-network", "Trace Filesystem and Network Operations", "Correlate file and socket activity.",
					"Produce `/root/trace-report.txt` containing both `openat` and `connect` evidence.",
					"linux", "ubuntu",
					fileTask("fs-evidence", "Capture file activity", "The report must contain `openat`.", "/root/trace-report.txt", "openat", "Trace a command and save its output."),
					fileTask("net-evidence", "Capture network activity", "The report must contain `connect`.", "/root/trace-report.txt", "connect", "Append the network trace evidence."),
				),
				lab("lab-kernel-modules", "Inspect Kernel Modules", "Map loaded modules to the subsystems they implement.",
					"Save the loaded module list to `/root/modules.txt`.",
					"linux", "ubuntu",
					fileTask("module-list", "Capture lsmod", "`/root/modules.txt` must contain `overlay`.", "/root/modules.txt", "overlay", "`lsmod > /root/modules.txt`"),
				),
				lab("lab-perf-analysis", "Investigate Performance with perf", "Use counters to find the hot path.",
					"Record a perf report containing `cycles` in `/root/perf-report.txt`.",
					"linux", "ubuntu",
					fileTask("perf-report", "Capture perf counters", "The report must contain `cycles`.", "/root/perf-report.txt", "cycles", "`perf stat -o /root/perf-report.txt ls`"),
				),
			),
			course("advanced-linux-networking", "Advanced Linux Networking", "networking", "advanced",
				"Master Linux packet flow: routing, namespaces, nftables, VPNs, traffic shaping and packet analysis.",
				26, []string{
					"Linux network interfaces", "iproute2", "Routing tables", "Policy-based routing",
					"Network namespaces", "Bridges and virtual interfaces", "VLAN tagging",
					"Bonding and link aggregation", "nftables", "iptables compatibility", "DNS resolution",
					"DHCP", "Network troubleshooting", "WireGuard VPN", "MTU and packet fragmentation",
					"Traffic shaping using tc", "TCP congestion control", "Packet inspection using tcpdump and Wireshark",
				}).withLabs(
				lab("lab-multi-subnet-network", "Build a Multi-Subnet Linux Network", "Route between two isolated subnets with firewall policy.",
					"Configure a second subnet on eth1, enable IPv4 forwarding, and allow DNS through the firewall.",
					"network", "networking",
					fileTask("netplan-subnet", "Configure the second subnet", "`/etc/netplan/02-lab.yaml` must contain `10.20.0.2/24`.", "/etc/netplan/02-lab.yaml", "10.20.0.2/24", "Write a netplan file for eth1 with the subnet."),
					state("ip-forwarding", "Enable IPv4 forwarding", "`net.ipv4.ip_forward` must be `1`.", map[string]any{"type": "sysctl", "key": "net.ipv4.ip_forward", "value": "1"}, "`sudo sysctl -w net.ipv4.ip_forward=1`"),
					state("firewall-dns", "Allow DNS", "Allow port 53 in the firewall.", map[string]any{"type": "firewall", "port": "53", "action": "allow"}, "`sudo ufw allow 53`"),
				),
			),
		},
	}
}
