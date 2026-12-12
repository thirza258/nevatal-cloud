package academy

// QuestionTemplate seeds one multiple-choice question.
type QuestionTemplate struct {
	Prompt      string
	Options     []string
	Correct     int
	Explanation string
}

// CatalogCertification seeds a professional certification.
type CatalogCertification struct {
	Slug         string
	Name         string
	Description  string
	Level        int
	Requirements CertificationRequirements
}

// QuestionBank returns four questions per technology. Courses draw from their
// technology bank; the practical examination is a separate, lab-backed check.
func QuestionBank() map[string][]QuestionTemplate {
	return map[string][]QuestionTemplate{
		"linux": {
			{"Which command shows the unit files and active state of a systemd service?", []string{"systemctl status nginx", "service --list", "journalctl nginx", "systemd-analyze nginx"}, 0, "`systemctl status` reports the unit state and recent log lines."},
			{"Which sysctl enables IPv4 forwarding?", []string{"net.ipv4.forwarding=1", "net.ipv4.ip_forward=1", "ipv4.forward=on", "kernel.forward_ipv4=1"}, 1, "`net.ipv4.ip_forward` is the correct knob."},
			{"What does a mode of 750 on a script grant?", []string{"Everyone execute", "Owner rwx, group rx, others none", "Owner rw only", "Group write access"}, 1, "750 = owner rwx, group r-x, others none."},
			{"Which cgroup v2 control caps a service's memory through systemd?", []string{"MemoryHigh", "MemoryMax", "memory.limit", "TasksMax"}, 1, "MemoryMax is the hard cgroup v2 memory limit."},
		},
		"networking": {
			{"What is the usable host range of 10.20.0.0/24?", []string{"10.20.0.0-10.20.0.255", "10.20.0.1-10.20.0.254", "10.20.0.1-10.20.0.255", "10.20.0.0-10.20.0.254"}, 1, "The network and broadcast addresses are not assignable hosts."},
			{"Which protocol provides a floating gateway for high availability?", []string{"VRRP", "STP", "LACP", "OSPF"}, 0, "VRRP elects a master that owns the virtual IP."},
			{"What does a VLAN tag add to an Ethernet frame?", []string{"A checksum", "A 12-bit VLAN identifier", "An IP address", "A MAC rewrite"}, 1, "802.1Q inserts a VLAN ID in the frame header."},
			{"Which nftables/ufw action exposes only HTTPS?", []string{"ufw allow 80", "ufw allow 443/tcp", "ufw deny 443", "ufw enable 443"}, 1, "443/tcp is HTTPS."},
		},
		"proxmox": {
			{"Which component stores cluster configuration in Proxmox VE?", []string{"pmxcfs", "corosync", "pveproxy", "zfs"}, 0, "pmxcfs is the replicated cluster filesystem."},
			{"What happens when a Proxmox cluster loses quorum?", []string{"VMs are deleted", "Configuration changes are blocked", "Storage is erased", "HA forces all VMs onto one node"}, 1, "Without quorum the cluster becomes read-only for configuration changes."},
			{"Which command creates a VM snapshot on node pve1 for VM 100?", []string{"pvesh snapshot 100", "qm snapshot 100 pre-upgrade", "pct snapshot 100", "zfs snapshot 100"}, 1, "`qm snapshot <vmid> <name>` creates a KVM snapshot."},
			{"What is `ciuser` in a cloud-init template?", []string{"The cluster user", "The guest default user", "A Proxmox API token", "The Corosync ring address"}, 1, "cloud-init creates the configured guest user."},
		},
		"storage": {
			{"Which ZFS layout survives one disk failure with the least capacity overhead?", []string{"stripe", "mirror", "raidz2", "raidz3"}, 1, "A mirror keeps one redundant copy per disk."},
			{"What does a ZFS pool status of DEGRADED mean?", []string{"The pool is read-only", "A device is missing or faulted but data is available", "The pool is rebuilding", "All data is lost"}, 1, "DEGRADED means redundancy is reduced, not lost."},
			{"Which protocol shares a filesystem over the network?", []string{"iSCSI", "NFS", "NVMe-oF", "SATA"}, 1, "NFS exports a filesystem; iSCSI exports a block device."},
			{"Which MinIO client command configures an endpoint alias?", []string{"mc config alias", "mc alias set", "mc endpoint add", "minio alias"}, 1, "`mc alias set` stores endpoint credentials."},
		},
		"backup": {
			{"What does Proxmox Backup Server deduplicate?", []string{"Only full backups", "Chunks across snapshots and hosts", "Database rows", "Network packets"}, 1, "PBS deduplicates variable-size chunks."},
			{"What is the purpose of a verification job?", []string{"Compress backups", "Prove restorable data integrity", "Delete old backups", "Encrypt the datastore"}, 1, "Verification reads and checks stored chunks."},
			{"What does a retention policy control?", []string{"Network bandwidth", "How many backup generations are kept", "Datastore encryption", "VM CPU count"}, 1, "Retention defines keep-last/keep-daily/etc."},
			{"Why are immutable backups important?", []string{"They are faster", "Ransomware cannot alter them", "They use less space", "They skip verification"}, 1, "Immutability prevents deletion or encryption by an attacker."},
		},
		"docker": {
			{"Which Linux primitives underpin containers?", []string{"Namespaces and cgroups", "VMs and hypercalls", "SELinux only", "LVM and RAID"}, 0, "Namespaces isolate views; cgroups limit resources."},
			{"What is the benefit of a multi-stage build?", []string{"Faster networking", "Smaller runtime images", "Automatic scaling", "Encrypted volumes"}, 1, "Only the final stage's artifacts ship."},
			{"Which Compose key defines a container health probe?", []string{"liveness", "healthcheck", "probe", "readiness"}, 1, "`healthcheck` runs a test inside the container."},
			{"Where should database data live in a container deployment?", []string{"Container writable layer", "A named volume or bind mount", "The image", "tmpfs in production"}, 1, "Volumes outlive container replacement."},
		},
		"cicd": {
			{"What distinguishes blue-green deployment?", []string{"Two identical environments switched by traffic", "Gradual percentage rollout", "A single canary pod", "Database sharding"}, 0, "Blue-green switches traffic between two complete environments."},
			{"Where should pipeline secrets be stored?", []string{"In the repository", "In the workflow YAML", "In the CI secret store", "In the Dockerfile"}, 2, "Secrets belong in the platform's encrypted secret store."},
			{"What is the safest first response to a failed canary?", []string{"Scale the canary up", "Roll back traffic to the stable version", "Delete monitoring", "Disable tests"}, 1, "Shift traffic back, then investigate."},
			{"Which artifact proves a pipeline built the deployed image?", []string{"A screenshot", "An immutable image digest", "A branch name", "A commit message"}, 1, "The digest uniquely identifies the image content."},
		},
		"iac": {
			{"What does Terraform state track?", []string{"Source code history", "Managed resource identity and attributes", "Container logs", "User sessions"}, 1, "State maps configuration to real resources."},
			{"What makes an Ansible task idempotent?", []string{"Running it twice produces the same end state", "It never fails", "It uses shell commands", "It runs only once"}, 0, "Idempotency converges to the declared state."},
			{"What is configuration drift?", []string{"A CI failure", "A difference between declared and actual state", "A slow network", "A provider upgrade"}, 1, "Drift is manual change outside the pipeline."},
			{"How should Terraform state be shared by a team?", []string{"In git", "In a locked remote backend", "On one engineer's laptop", "In the Docker image"}, 1, "Remote state with locking prevents concurrent corruption."},
		},
		"kubernetes": {
			{"Which control-plane component persists cluster state?", []string{"kubelet", "etcd", "scheduler", "kube-proxy"}, 1, "etcd is the consistent key-value store."},
			{"What does a NetworkPolicy with an empty podSelector and no rules do?", []string{"Allow all traffic", "Deny all selected traffic", "Delete pods", "Expose a service"}, 1, "Empty selection with no ingress rules denies all."},
			{"Which object scales replicas from observed CPU?", []string{"PodDisruptionBudget", "HorizontalPodAutoscaler", "Ingress", "ConfigMap"}, 1, "HPA adjusts replicas from metrics."},
			{"What does a PersistentVolumeClaim request?", []string{"CPU and memory", "Storage with access modes and size", "A namespace", "A service IP"}, 1, "PVCs bind to PVs matching the request."},
		},
		"database": {
			{"What does PostgreSQL WAL enable?", []string{"Query caching", "Crash recovery and replication", "Connection pooling", "Index-only scans"}, 1, "WAL records changes before data files are updated."},
			{"Which artifacts are required for point-in-time recovery?", []string{"A base backup and archived WAL", "Only a schema dump", "A running replica", "pgBouncer logs"}, 0, "Restore the base backup, then replay WAL to the target time."},
			{"What is streaming replication?", []string{"Copying logical SQL statements", "Shipping WAL to a standby that applies it", "Exporting CSV files", "Using shared storage only"}, 1, "The standby streams and applies WAL continuously."},
			{"Why use PgBouncer?", []string{"Encrypt data at rest", "Reduce connection overhead by pooling", "Replace backups", "Shard tables"}, 1, "A pooler multiplexes many clients onto fewer server connections."},
		},
		"security": {
			{"What does dropping all Linux capabilities achieve?", []string{"Root login is disabled", "The process cannot exercise privileged kernel operations", "The container cannot start", "SELinux is disabled"}, 1, "Capabilities gate privileged operations; dropping them removes privilege."},
			{"Which service records privileged file access for audit?", []string{"auditd", "fail2ban", "chronyd", "rsyslog"}, 0, "auditd records kernel audit events from watch rules."},
			{"What does mutual TLS add beyond server TLS?", []string{"Faster handshakes", "Client certificate authentication", "Compression", "DNS resolution"}, 1, "Both peers present and verify certificates."},
			{"What is the principle of least privilege?", []string{"Every user is root", "Only the minimum access needed is granted", "All logs are public", "Passwords never expire"}, 1, "Grant the smallest scope required for the task."},
		},
		"observability": {
			{"What is an SLI?", []string{"A contract with penalties", "A measured indicator of service behavior", "A log level", "An alert route"}, 1, "SLIs are measurements such as success rate and latency."},
			{"What is an error budget?", []string{"The cost of monitoring", "The allowed unreliability implied by the SLO", "A backup quota", "The number of alerts"}, 1, "Error budget = 1 - SLO target."},
			{"What should an alert target first?", []string{"Every CPU spike", "User-visible symptoms", "Nightly cron jobs", "Disk serial numbers"}, 1, "Symptom-based alerts reduce fatigue."},
			{"Which open standard unifies traces, metrics and logs?", []string{"SNMP", "OpenTelemetry", "SMTP", "Syslog only"}, 1, "OpenTelemetry provides the common telemetry model."},
		},
		"sre": {
			{"What does RTO measure?", []string{"Acceptable data loss", "Time to restore service", "Requests per second", "Backup size"}, 1, "RTO is the recovery time objective."},
			{"What does RPO measure?", []string{"Acceptable data loss window", "Time to restore service", "Replication lag", "Disk throughput"}, 0, "RPO is the recovery point objective."},
			{"How do you prove a disaster recovery plan works?", []string{"Read it carefully", "Run a recovery exercise and measure RTO/RPO", "Store it in git", "Alert on it"}, 1, "Only a tested recovery proves the plan."},
			{"What is graceful degradation?", []string{"Crashing quickly", "Shedding non-critical features to preserve core service", "Scaling down to zero", "Removing monitoring"}, 1, "Protect the critical path under pressure."},
		},
		"cloud": {
			{"What is tenant isolation?", []string{"Sharing one account", "Separating identity, network and data per tenant", "Using one namespace", "Disabling quotas"}, 1, "Isolation spans identity, network, storage and quotas."},
			{"Why are per-tenant quotas required in a private cloud?", []string{"They look better", "To prevent one tenant consuming shared capacity", "To encrypt disks", "To enable DNS"}, 1, "Quotas bound noisy-neighbor impact."},
			{"What should an automation API token receive?", []string{"Administrator everywhere", "The least privilege needed for its scope", "Root credentials", "No expiry on all scopes"}, 1, "Scope tokens to the exact automation need."},
			{"Which layer schedules workloads onto virtualization nodes?", []string{"The scheduler / resource manager", "The DNS server", "The backup server", "The certificate authority"}, 0, "Scheduling places workloads by capacity and policy."},
		},
		"ai": {
			{"Which command reports NVIDIA GPU utilization?", []string{"nvidia-smi", "lscpu", "lsblk", "free -h"}, 0, "nvidia-smi queries GPU state."},
			{"What does vLLM expose for inference clients?", []string{"An OpenAI-compatible API", "A MySQL port", "An LDAP endpoint", "A SMB share"}, 0, "vLLM serves an OpenAI-compatible HTTP API."},
			{"Why isolate GPU workloads with cgroups and device controls?", []string{"To share all memory", "To prevent one workload starving others", "To disable drivers", "To avoid monitoring"}, 1, "Isolation protects the shared accelerator."},
			{"Which metric is essential for GPU capacity planning?", []string{"GPU memory utilization", "Page views", "Shell history size", "DNS TTL"}, 0, "Memory pressure is the common GPU bottleneck."},
		},
		"platform": {
			{"What is a golden path?", []string{"A paved, supported route for common work", "A privileged account", "A backup schedule", "A firewall rule"}, 0, "Golden paths reduce cognitive load with supported defaults."},
			{"What belongs in a service catalog entry?", []string{"Ownership, SLOs, dependencies and runbooks", "Only the repository URL", "Only the container image", "Nothing public"}, 0, "Catalog entries make ownership and expectations explicit."},
			{"What does policy as code enforce?", []string{"Documentation style", "Guardrails automatically in the delivery path", "TLS certificates", "Backup retention only"}, 1, "Policies are executable checks on infrastructure and manifests."},
			{"Why do platform teams build self-service APIs?", []string{"To centralize tickets", "To let teams provision paved-road resources safely", "To remove observability", "To bypass approvals"}, 1, "Self-service reduces lead time within guardrails."},
		},
		"baremetal": {
			{"What is iDRAC?", []string{"A Dell out-of-band management controller", "A RAID level", "A Linux scheduler", "A network protocol"}, 0, "iDRAC provides remote console, power and inventory."},
			{"What does HBA mode do for a RAID controller?", []string{"Adds RAID 5", "Passes disks through individually", "Encrypts disks", "Caches writes"}, 1, "HBA mode exposes raw disks for software RAID/ZFS."},
			{"Why does ECC memory matter?", []string{"It is faster", "It detects and corrects memory bit errors", "It increases capacity", "It replaces backups"}, 1, "ECC protects data integrity against bit flips."},
			{"What should precede a firmware update?", []string{"A backup and maintenance window", "A reboot loop", "Disabling monitoring", "Deleting RAID metadata"}, 0, "Firmware changes need rollback and capacity planning."},
		},
	}
}

// Certifications returns the nine professional certification levels.
func Certifications() []CatalogCertification {
	return []CatalogCertification{
		{
			Slug: "linux-system-administrator", Name: "Linux System Administrator", Level: 1,
			Description: "Demonstrate practical production Ubuntu administration.",
			Requirements: CertificationRequirements{
				CourseSlugs: []string{"advanced-ubuntu-linux-administration"},
				LabSlugs:    []string{"lab-production-ubuntu-server", "lab-custom-systemd-service"},
				MinLabScore: 70, MinQuizScore: 70, RequiresPractical: true,
				PracticalCourseSlugs: []string{"advanced-ubuntu-linux-administration"},
			},
		},
		{
			Slug: "advanced-linux-engineer", Name: "Advanced Linux Engineer", Level: 2,
			Description: "Prove advanced internals, automation and Linux networking competency.",
			Requirements: CertificationRequirements{
				CourseSlugs: []string{"advanced-ubuntu-linux-administration", "advanced-linux-internals", "advanced-linux-networking"},
				LabSlugs:    []string{"lab-namespaces", "lab-multi-subnet-network"},
				MinLabScore: 70, MinQuizScore: 70, RequiresPractical: true,
				PracticalCourseSlugs: []string{"advanced-ubuntu-linux-administration", "advanced-linux-internals", "advanced-linux-networking"},
			},
		},
		{
			Slug: "proxmox-virtualization-engineer", Name: "Proxmox Virtualization Engineer", Level: 3,
			Description: "Operate Proxmox clusters, advanced storage and backup recovery.",
			Requirements: CertificationRequirements{
				CourseSlugs: []string{"proxmox-ve-administration", "advanced-proxmox-cluster-engineering", "proxmox-advanced-storage", "proxmox-backup-server"},
				LabSlugs:    []string{"lab-proxmox-cluster", "lab-zfs-mirror", "lab-backup-recovery"},
				MinLabScore: 70, MinQuizScore: 70, RequiresPractical: true,
				PracticalCourseSlugs: []string{"proxmox-ve-administration", "advanced-proxmox-cluster-engineering", "proxmox-advanced-storage", "proxmox-backup-server"},
			},
		},
		{
			Slug: "devops-infrastructure-engineer", Name: "DevOps Infrastructure Engineer", Level: 4,
			Description: "Build containerized delivery pipelines and infrastructure as code.",
			Requirements: CertificationRequirements{
				CourseSlugs: []string{"advanced-docker-engineering", "cicd-engineering", "infrastructure-as-code"},
				LabSlugs:    []string{"lab-multi-container-app", "lab-cicd-pipeline", "lab-terraform-provision"},
				MinLabScore: 70, MinQuizScore: 70, RequiresPractical: true,
				PracticalCourseSlugs: []string{"advanced-docker-engineering", "cicd-engineering", "infrastructure-as-code"},
			},
		},
		{
			Slug: "kubernetes-administrator", Name: "Kubernetes Administrator", Level: 5,
			Description: "Administer Kubernetes workloads, policy, storage and recovery.",
			Requirements: CertificationRequirements{
				CourseSlugs: []string{"kubernetes-fundamentals", "advanced-kubernetes-administration"},
				LabSlugs:    []string{"lab-fullstack-app", "lab-break-restore"},
				MinLabScore: 70, MinQuizScore: 70, RequiresPractical: true,
				PracticalCourseSlugs: []string{"advanced-kubernetes-administration"},
			},
		},
		{
			Slug: "network-infrastructure-engineer", Name: "Network Infrastructure Engineer", Level: 6,
			Description: "Design segmented enterprise and site-to-site networks.",
			Requirements: CertificationRequirements{
				CourseSlugs: []string{"enterprise-networking", "advanced-infrastructure-networking"},
				LabSlugs:    []string{"lab-enterprise-network", "lab-site-to-site-vpn"},
				MinLabScore: 70, MinQuizScore: 70, RequiresPractical: true,
				PracticalCourseSlugs: []string{"enterprise-networking", "advanced-infrastructure-networking"},
			},
		},
		{
			Slug: "infrastructure-security-engineer", Name: "Infrastructure Security Engineer", Level: 7,
			Description: "Harden hosts, hypervisors and containers with verifiable controls.",
			Requirements: CertificationRequirements{
				CourseSlugs: []string{"linux-and-infrastructure-security", "virtualization-and-cloud-security"},
				LabSlugs:    []string{"lab-linux-hardening", "lab-container-isolation"},
				MinLabScore: 70, MinQuizScore: 70, RequiresPractical: true,
				PracticalCourseSlugs: []string{"linux-and-infrastructure-security", "virtualization-and-cloud-security"},
			},
		},
		{
			Slug: "site-reliability-engineer", Name: "Site Reliability Engineer", Level: 8,
			Description: "Operate observable, highly available systems with tested recovery.",
			Requirements: CertificationRequirements{
				CourseSlugs: []string{"observability-and-monitoring", "high-availability-engineering", "disaster-recovery-engineering"},
				LabSlugs:    []string{"lab-ha-application", "lab-rto-rpo", "lab-backup-integrity"},
				MinLabScore: 70, MinQuizScore: 70, RequiresPractical: true,
				PracticalCourseSlugs: []string{"observability-and-monitoring", "high-availability-engineering", "disaster-recovery-engineering"},
			},
		},
		{
			Slug: "cloud-infrastructure-architect", Name: "Cloud Infrastructure Architect", Level: 9,
			Description: "Complete the capstone portfolio across compute, virtualization, Kubernetes, networking, HA, automation and AI.",
			Requirements: CertificationRequirements{
				CourseSlugs: []string{
					"capstone-production-ubuntu-server", "capstone-proxmox-private-cloud", "capstone-kubernetes-production-cluster",
					"capstone-enterprise-network", "capstone-highly-available-application", "capstone-infrastructure-automation",
					"capstone-ai-compute-infrastructure",
				},
				LabSlugs: []string{
					"capstone-production-ubuntu-lab", "capstone-proxmox-private-cloud-lab", "capstone-kubernetes-production-lab",
					"capstone-enterprise-network-lab", "capstone-ha-application-lab", "capstone-automation-lab", "capstone-ai-compute-lab",
				},
				MinLabScore: 80, MinQuizScore: 70, RequiresPractical: true, RequiresCapstone: true,
				PracticalCourseSlugs: []string{
					"capstone-production-ubuntu-server", "capstone-proxmox-private-cloud", "capstone-kubernetes-production-cluster",
					"capstone-enterprise-network", "capstone-highly-available-application", "capstone-infrastructure-automation",
					"capstone-ai-compute-infrastructure",
				},
			},
		},
	}
}
