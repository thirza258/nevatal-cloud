# PRD: Nevatal Cloud — Advanced Infrastructure Academy

**Version:** 1.0  
**Priority:** High  
**Category:** Education, DevOps, Infrastructure Engineering  
**Platform:** Nevatal Cloud  
**Status:** Proposed

---

# 1. Executive Summary

## 1.1 Vision

Transform Nevatal Cloud into an advanced infrastructure engineering learning platform that combines:

- Structured technical courses.
- Interactive Linux terminals.
- Real Proxmox virtualization labs.
- Automated infrastructure laboratories.
- Kubernetes and container orchestration environments.
- Networking and security simulations.
- AI-powered infrastructure tutoring.
- Practical engineering assessments.
- Professional certification and skill progression.

Users should be able to progress from advanced Linux administration to operating production-grade infrastructure.

The platform should provide real infrastructure experience rather than relying exclusively on theoretical learning.

## 1.2 Core Principles

1. **Learn by doing:** Every major technical concept should have an associated practical laboratory.
2. **Real infrastructure:** Use actual Ubuntu servers, Proxmox VMs, Docker containers and Kubernetes clusters where appropriate.
3. **Progressive difficulty:** Introduce advanced concepts through increasingly complex engineering challenges.
4. **Production-oriented:** Teach operational practices used in real infrastructure environments.
5. **AI-assisted:** Integrate the existing Nevatal AI Infrastructure Orchestrator into the learning experience.
6. **Measurable competency:** Evaluate users through practical tasks, not just multiple-choice quizzes.

---

# 2. Course Architecture

Organize the academy into eight major learning schools.

| School | Main subject |
|---|---|
| Linux Engineering | Ubuntu, Debian, Linux internals and administration |
| Virtualization Engineering | Proxmox VE, KVM, QEMU, LXC |
| DevOps Engineering | Docker, Compose, CI/CD and deployment |
| Kubernetes Engineering | k3s, Kubernetes, Helm and cluster operations |
| Network Engineering | TCP/IP, routing, VLANs, DNS, firewalls and VPNs |
| Storage Engineering | ZFS, RAID, LVM, NFS, Ceph and backups |
| Security Engineering | Linux hardening, IAM, TLS, zero trust and auditing |
| Site Reliability Engineering | Monitoring, observability, HA, disaster recovery and automation |

Each school contains multiple courses, learning paths, practical labs and assessments.

# 3. Linux Engineering School

## 3.1 Advanced Ubuntu Linux Administration

**Difficulty:** Intermediate to Advanced

Modules:

1. Ubuntu Server architecture and installation.
2. Linux filesystem hierarchy.
3. Users, groups and permission management.
4. Advanced file permissions, ACLs and capabilities.
5. Systemd services, targets and dependencies.
6. Process management and signals.
7. Kernel parameters and sysctl.
8. Package management with APT and dpkg.
9. Linux repositories and package pinning.
10. Environment variables and shell configuration.
11. Bash scripting and automation.
12. Cron and systemd timers.
13. Linux logging with journald and rsyslog.
14. Disk partitioning and filesystem management.
15. Mount points, fstab and UUIDs.
16. Swap and memory management.
17. SSH administration and key-based authentication.
18. Linux performance analysis.
19. Troubleshooting boot failures.
20. Kernel upgrades and recovery.

### Practical laboratories

- Configure a production-style Ubuntu server.
- Create users with restricted privileges.
- Build custom systemd services.
- Automate maintenance using Bash.
- Configure scheduled backup jobs.
- Diagnose CPU and memory bottlenecks.
- Recover a server with a broken filesystem configuration.
- Configure SSH security and fail2ban.
- Investigate failed system services.
- Create a reusable server initialization script.

## 3.2 Advanced Linux Internals

**Difficulty:** Advanced

Modules:

- Linux kernel architecture.
- Kernel modules.
- Linux namespaces.
- Control groups (cgroups v2).
- Process scheduling.
- Virtual memory and paging.
- Memory pressure and OOM killer.
- Linux capabilities.
- Seccomp and syscall filtering.
- OverlayFS.
- Linux boot process and initramfs.
- eBPF fundamentals.
- Tracing with strace.
- Performance analysis with perf.
- Hardware and device management.
- udev and device discovery.

### Practical laboratories

- Inspect process system calls using strace.
- Create isolated namespaces.
- Configure cgroup resource limits.
- Analyze OOM killer incidents.
- Trace filesystem and network operations.
- Inspect kernel modules.
- Investigate system performance using perf.

## 3.3 Advanced Linux Networking

Modules:

- Linux network interfaces.
- iproute2.
- Routing tables.
- Policy-based routing.
- Network namespaces.
- Bridges and virtual interfaces.
- VLAN tagging.
- Bonding and link aggregation.
- nftables.
- iptables compatibility.
- DNS resolution.
- DHCP.
- Network troubleshooting.
- WireGuard VPN.
- MTU and packet fragmentation.
- Traffic shaping using tc.
- TCP congestion control.
- Packet inspection using tcpdump and Wireshark.

### Practical laboratories

Build a multi-subnet Linux network with routing, firewall policies and isolated network namespaces.

---

# 4. Proxmox Virtualization Engineering School

This should be one of the most important schools because Proxmox is the underlying virtualization platform of Nevatal Cloud.

## 4.1 Proxmox VE Administration

**Difficulty:** Intermediate to Advanced

Modules:

1. Proxmox VE architecture.
2. Installation and initial configuration.
3. Datacenter and node management.
4. Web UI and command-line administration.
5. PVE API and authentication.
6. Users, roles and ACLs.
7. API tokens and privilege separation.
8. VM lifecycle management.
9. KVM and QEMU architecture.
10. LXC container architecture.
11. Cloud-init integration.
12. VM templates and cloning.
13. Hardware passthrough.
14. PCIe and GPU passthrough.
15. CPU types and NUMA.
16. Ballooning and memory allocation.
17. VM snapshots and rollback.
18. VM migration.
19. Storage configuration.
20. Proxmox firewall.
21. Cluster architecture.
22. High availability.
23. Proxmox task monitoring.
24. API automation with Python and Go.

### Practical laboratories

- Install Proxmox VE inside a nested virtualization environment.
- Create a Proxmox cluster.
- Provision Ubuntu VMs through the API.
- Create cloud-init templates.
- Configure API tokens with least privilege.
- Configure VM snapshots and rollback.
- Migrate VMs between nodes.
- Configure Proxmox firewall rules.
- Create an automated VM provisioning script.
- Build a reusable Proxmox VM template catalog.

## 4.2 Advanced Proxmox Cluster Engineering

**Difficulty:** Expert

Modules:

- Cluster filesystem (pmxcfs).
- Corosync architecture.
- Quorum and voting.
- Cluster networking.
- HA manager.
- HA resource groups.
- Fencing and watchdogs.
- Live migration.
- Storage replication.
- Cluster maintenance.
- Node failure recovery.
- Split-brain prevention.
- Rolling upgrades.
- Cluster troubleshooting.

### Practical laboratories

- Build a multi-node cluster.
- Simulate node failure.
- Investigate quorum loss.
- Configure HA resources.
- Perform live migration.
- Recover a failed cluster node.
- Design a maintenance procedure.

Important: Destructive cluster exercises must run in isolated environments. Never expose the production Proxmox cluster to student experiments.

## 4.3 Proxmox Advanced Storage

Modules:

- ZFS architecture.
- ZFS pools and datasets.
- Mirrors, RAIDZ1, RAIDZ2 and RAIDZ3.
- ARC and L2ARC.
- ZIL and SLOG.
- ZFS compression.
- ZFS snapshots.
- ZFS replication.
- LVM and LVM-thin.
- Directory storage.
- NFS and iSCSI.
- Ceph architecture.
- RBD and CephFS.
- Storage performance benchmarking.
- Disk failure and recovery.

### Practical laboratories

- Build a ZFS mirror.
- Configure RAIDZ storage.
- Benchmark different storage configurations.
- Investigate degraded pools.
- Configure scheduled snapshots.
- Perform storage recovery.
- Configure NFS-backed Proxmox storage.

## 4.4 Proxmox Backup Server

Modules:

- PBS architecture.
- Datastore configuration.
- Backup jobs.
- Incremental backups.
- Deduplication.
- Compression.
- Verification jobs.
- Retention policies.
- Pruning and garbage collection.
- Encryption.
- Remote synchronization.
- Disaster recovery.

### Practical laboratories

Build a backup and recovery architecture with automated backup policies and a full VM restoration exercise.

---

# 5. DevOps and Container Engineering School

## 5.1 Advanced Docker Engineering

Modules:

- Docker architecture.
- Docker Engine and containerd.
- Namespaces and cgroups.
- Docker networking.
- Bridge, host and overlay networking.
- Docker volumes.
- Bind mounts.
- Docker Compose.
- Multi-stage builds.
- BuildKit.
- Image optimization.
- Image security scanning.
- Container resource limits.
- Health checks.
- Container logging.
- Docker secrets.
- Container debugging.
- Rootless Docker.
- Docker daemon security.

### Practical laboratories

- Deploy a multi-container application.
- Create optimized Docker images.
- Configure private Docker networking.
- Deploy PostgreSQL with persistent storage.
- Implement application health checks.
- Debug failing containers.
- Configure resource constraints.
- Build a production-ready Compose stack.

## 5.2 CI/CD Engineering

Modules:

- Git and branching strategies.
- GitHub Actions.
- Automated testing.
- Build pipelines.
- Docker image publishing.
- Container registries.
- Deployment automation.
- Rolling deployments.
- Blue-green deployments.
- Canary releases.
- Secrets management.
- Rollback strategies.
- Deployment observability.

### Practical laboratories

Create a complete pipeline:

GitHub → Automated Tests → Docker Build → Container Registry → Deployment → Health Verification.

## 5.3 Infrastructure as Code

Modules:

- Terraform fundamentals.
- Terraform providers.
- State management.
- Modules.
- Variables and outputs.
- Ansible architecture.
- Inventory management.
- Playbooks and roles.
- Idempotency.
- Dynamic inventory.
- Configuration drift.
- GitOps fundamentals.
- OpenTofu.

### Practical laboratories

- Provision infrastructure through Terraform.
- Configure Ubuntu using Ansible.
- Create reusable infrastructure modules.
- Automate Proxmox VM provisioning.
- Detect and correct configuration drift.

---

# 6. Kubernetes Engineering School

## 6.1 Kubernetes Fundamentals

Modules:

- Kubernetes architecture.
- Control plane.
- API server.
- etcd.
- Scheduler.
- Controller manager.
- Kubelet.
- Container runtime.
- Pods.
- Deployments.
- ReplicaSets.
- StatefulSets.
- DaemonSets.
- Services.
- ConfigMaps.
- Secrets.
- PersistentVolumes.
- PersistentVolumeClaims.
- Namespaces.
- Ingress.
- DNS.

## 6.2 Advanced Kubernetes Administration

Modules:

- Kubernetes networking.
- CNI architecture.
- CoreDNS.
- NetworkPolicies.
- RBAC.
- Admission controllers.
- Resource requests and limits.
- HPA and VPA.
- Pod disruption budgets.
- Scheduling and affinity.
- Taints and tolerations.
- Storage classes.
- CSI drivers.
- Helm.
- Kustomize.
- Cluster upgrades.
- Backup and recovery with Velero.
- Kubernetes security.
- Multi-cluster architecture.

## 6.3 Kubernetes Production Engineering

Modules:

- Highly available control planes.
- etcd backup and restoration.
- Cluster autoscaling.
- GitOps with Argo CD or Flux.
- Service mesh fundamentals.
- Istio and Linkerd.
- Observability.
- OpenTelemetry.
- Prometheus and Grafana.
- Loki.
- Distributed tracing.
- Zero-downtime deployment.
- Production incident response.

### Practical laboratories

- Deploy a k3s cluster.
- Build a multi-node Kubernetes cluster.
- Deploy a full-stack application.
- Configure persistent storage.
- Implement network isolation.
- Configure autoscaling.
- Break and restore Kubernetes components.
- Perform a rolling cluster upgrade.

---

# 7. Network Engineering School

## 7.1 Enterprise Networking

Modules:

- OSI and TCP/IP models.
- IPv4 and IPv6.
- Subnetting and CIDR.
- Static and dynamic routing.
- OSPF fundamentals.
- BGP fundamentals.
- VLANs.
- Trunking.
- LACP.
- Spanning Tree Protocol.
- DHCP.
- DNS.
- NAT.
- Reverse proxies.
- Load balancing.
- HAProxy.
- Nginx.
- VRRP and Keepalived.

## 7.2 Advanced Infrastructure Networking

Modules:

- Software-defined networking.
- VXLAN.
- EVPN fundamentals.
- WireGuard.
- IPsec.
- Site-to-site VPN.
- Zero Trust Network Access.
- Firewall architectures.
- Network segmentation.
- Traffic analysis.
- DDoS mitigation fundamentals.
- Cloudflare Tunnel.
- Private network connectivity.
- IPv6 deployment.

### Practical laboratories

Build a simulated enterprise network containing multiple subnets, VLANs, firewalls, reverse proxies and redundant gateways.

---

# 8. Storage and Database Engineering School

## 8.1 Storage Engineering

Modules:

- HDD and SSD architecture.
- NVMe.
- SAS and SATA.
- RAID controllers.
- Software RAID.
- ZFS.
- LVM.
- Filesystem internals.
- ext4 and XFS.
- NFS.
- SMB.
- iSCSI.
- Object storage.
- S3-compatible storage.
- MinIO.
- Ceph.
- Storage performance analysis.

## 8.2 Database Infrastructure

Modules:

- PostgreSQL architecture.
- PostgreSQL administration.
- Replication.
- Streaming replication.
- Connection pooling.
- PgBouncer.
- Backup and restoration.
- Point-in-time recovery.
- WAL management.
- Query performance.
- Index optimization.
- High availability.
- Database monitoring.
- Redis administration.

### Practical laboratories

- Deploy PostgreSQL with persistent storage.
- Configure replication.
- Perform point-in-time recovery.
- Configure database monitoring.
- Benchmark database performance.
- Build a highly available database architecture.

---

# 9. Security Engineering School

## 9.1 Linux and Infrastructure Security

Modules:

- Linux security architecture.
- SSH hardening.
- sudo policies.
- PAM.
- Linux capabilities.
- AppArmor.
- SELinux fundamentals.
- nftables.
- Fail2ban.
- Auditd.
- Secure boot.
- Kernel hardening.
- CIS benchmarks.
- Vulnerability scanning.
- Patch management.
- Secret management.
- TLS and certificate management.

## 9.2 Virtualization and Cloud Security

Modules:

- Proxmox security.
- Hypervisor isolation.
- VM escape threat models.
- Container isolation.
- Multi-tenant security.
- API authentication.
- API authorization.
- RBAC.
- Network segmentation.
- Tenant isolation.
- Secure cloud-init.
- Supply-chain security.
- Image provenance.
- Infrastructure audit trails.

## 9.3 Security Operations

Modules:

- Security monitoring.
- SIEM fundamentals.
- Wazuh.
- Suricata.
- Intrusion detection.
- Log analysis.
- Incident response.
- Forensics fundamentals.
- Threat modeling.
- Security incident recovery.

All security exercises must use isolated, authorized environments.

---

# 10. Site Reliability Engineering School

## 10.1 Observability and Monitoring

Modules:

- Metrics, logs and traces.
- Prometheus.
- Grafana.
- Loki.
- OpenTelemetry.
- Alertmanager.
- Node Exporter.
- cAdvisor.
- Distributed tracing.
- Log aggregation.
- Dashboard engineering.
- Alert fatigue.
- SLI, SLO and SLA.
- Error budgets.

## 10.2 High Availability Engineering

Modules:

- Redundancy.
- Failover.
- Load balancing.
- HAProxy.
- Keepalived.
- Database failover.
- Cluster architecture.
- Health checks.
- Graceful degradation.
- Rolling deployments.
- Capacity planning.

## 10.3 Disaster Recovery Engineering

Modules:

- RPO and RTO.
- Backup architecture.
- Immutable backups.
- Off-site backups.
- Disaster recovery planning.
- Recovery testing.
- Infrastructure reconstruction.
- Database recovery.
- VM restoration.
- Incident runbooks.
- Business continuity.

### Practical laboratories

- Simulate a server failure.
- Investigate service outages.
- Configure automated alerts.
- Recover a complete application stack.
- Test backup integrity.
- Measure RTO and RPO.

---

# 11. Advanced Infrastructure Specializations

Add optional professional learning paths.

## 11.1 Bare-Metal Server Engineering

- Dell PowerEdge architecture.
- iDRAC.
- BIOS and UEFI.
- RAID controllers.
- HBA mode.
- IPMI.
- BMC.
- ECC memory.
- NUMA.
- CPU virtualization extensions.
- Hardware monitoring.
- Firmware lifecycle management.
- Rack and power management.

## 11.2 Private Cloud Engineering

- OpenStack fundamentals.
- Proxmox-based private cloud.
- Multi-node virtualization.
- Tenant isolation.
- Resource scheduling.
- Cloud networking.
- Private cloud architecture.
- Multi-tenant provisioning.

## 11.3 AI Infrastructure Engineering

- GPU virtualization fundamentals.
- CUDA architecture.
- GPU passthrough.
- NVIDIA drivers.
- Containerized AI workloads.
- vLLM deployment.
- Ollama deployment.
- Model serving.
- GPU resource monitoring.
- Distributed inference.
- AI workload orchestration.
- Vector database infrastructure.

## 11.4 Platform Engineering

- Internal developer platforms.
- Self-service infrastructure.
- Developer portals.
- Service catalogs.
- Golden paths.
- Infrastructure templates.
- Platform APIs.
- GitOps.
- Developer experience.
- Policy as code.

---

# 12. Interactive Infrastructure Laboratory System

This is the most important product feature.

Users should not simply read a lesson and answer a quiz. They should have an environment in which they can execute the actual commands and observe their results.

## 12.1 Laboratory Types

Support the following laboratory environments:

| Environment | Technology |
|---|---|
| Linux terminal | Ubuntu/Debian VM |
| Docker lab | Docker-enabled VM |
| Networking lab | Isolated Linux namespaces and virtual networks |
| Proxmox lab | Nested Proxmox or isolated simulation |
| Kubernetes lab | k3s or multi-node cluster |
| Storage lab | Virtual disks and isolated storage pools |
| Security lab | Disposable security-focused VMs |
| Database lab | PostgreSQL and Redis |
| Automation lab | Ansible and Terraform |
| SRE lab | Prometheus, Grafana and monitoring stack |

## 12.2 Laboratory Lifecycle

Every lab should support:

1. Environment provisioning.
2. Automated initialization.
3. Lab instructions.
4. Terminal access.
5. Live task verification.
6. Hints and documentation.
7. Automated grading.
8. Reset environment.
9. Save progress.
10. Lab expiration and cleanup.

## 12.3 Interactive Terminal

Implement an in-browser terminal with:

- WebSocket-based terminal sessions.
- xterm.js frontend.
- Secure backend terminal gateway.
- Session isolation.
- Resize support.
- Terminal history.
- Copy and paste.
- Multiple terminal tabs.
- Session timeout.
- Resource monitoring.

The terminal must connect to the user's assigned lab environment, never directly to the host hypervisor.

## 12.4 Lab Environment Provisioning

Integrate with the existing Nevatal VM provisioning engine.

Example:

User starts Ubuntu Administration Lab.

1. Backend requests a lab environment.
2. Resource manager checks available capacity.
3. Proxmox provisions a dedicated VM from an approved template.
4. Cloud-init installs the required tools and configuration.
5. Lab initialization script executes.
6. Terminal gateway creates a restricted session.
7. User receives the lab environment.
8. Evaluation engine monitors task completion.
9. User can submit the lab.
10. Environment is suspended, reset or destroyed according to the lab policy.

Use a separate resource pool, quotas and network boundaries for educational environments.

---

# 13. Interactive Course Experience

## 13.1 Course Structure

Every course should follow:

School → Learning Path → Course → Module → Lesson → Practical Lab → Assessment.

A lesson can contain:

- Written documentation.
- Diagrams.
- Code examples.
- Command demonstrations.
- Interactive exercises.
- Embedded terminal.
- Practical assignments.
- Knowledge checks.
- References.

## 13.2 Learning Dashboard

Create a dedicated `/dashboard/academy` section.

Features:

- Learning overview.
- Enrolled courses.
- Current learning paths.
- Progress tracking.
- Completed laboratories.
- Upcoming assessments.
- Skill achievements.
- Certificates.
- Recommended courses.
- Learning history.

## 13.3 Course Catalog

Create `/dashboard/academy/courses`.

Features:

- Search.
- Categories.
- Difficulty filters.
- Technology filters.
- Learning duration.
- Course prerequisites.
- Skill requirements.
- Course completion rates.
- Course ratings.
- Enrollment.

## 13.4 Interactive Documentation

Support:

- Syntax-highlighted code blocks.
- Copy command functionality.
- Command execution in associated labs.
- Expandable technical explanations.
- Architecture diagrams.
- Interactive network diagrams.
- Configuration comparisons.
- Troubleshooting scenarios.

---

# 14. AI Infrastructure Tutor

Integrate the existing OpenRouter AI assistant and AI Infrastructure Orchestrator.

The AI tutor should understand the current course, lesson, lab instructions and learning progress.

## Features

### 14.1 Context-Aware Teaching

The AI should understand:

- Current school.
- Current course.
- Current module.
- Current lesson.
- Current lab.
- User's current skill level.
- Previous assessment results.

### 14.2 Terminal Troubleshooting

Users can ask:

- Why is my systemd service failing?
- Why can't my VM access the internet?
- Why is my ZFS pool degraded?
- Why is my Kubernetes pod stuck in CrashLoopBackOff?
- Why is my Docker container unable to resolve DNS?

The tutor can inspect authorized lab diagnostics and provide explanations.

### 14.3 AI Learning Assistant

Support:

- Explain technical concepts.
- Generate additional exercises.
- Provide progressive hints.
- Explain terminal output.
- Review configuration files.
- Suggest debugging commands.
- Generate architecture diagrams.
- Create practice exams.
- Recommend the next learning module.

### 14.4 AI Safety

The AI tutor must not automatically execute destructive infrastructure operations.

It should distinguish between:

- Read-only diagnostic commands.
- Reversible configuration changes.
- Resource-intensive operations.
- Destructive operations.

All infrastructure mutations must follow the existing orchestrator's policy, validation and approval model.

---

# 15. Assessment and Certification

## 15.1 Assessment Types

- Multiple-choice quizzes.
- Command-line exercises.
- Configuration assignments.
- Troubleshooting challenges.
- Architecture design.
- Infrastructure deployment.
- Practical examinations.
- Final capstone projects.

## 15.2 Automated Lab Grading

Evaluate:

- Expected command results.
- Service health.
- Configuration correctness.
- Network connectivity.
- Security policies.
- Resource allocation.
- Deployment success.
- Final system state.

Do not grade solely on command history. Multiple valid implementation approaches should be accepted where appropriate.

## 15.3 Certification Levels

| Level | Certification |
|---|---|
| 1 | Linux System Administrator |
| 2 | Advanced Linux Engineer |
| 3 | Proxmox Virtualization Engineer |
| 4 | DevOps Infrastructure Engineer |
| 5 | Kubernetes Administrator |
| 6 | Network Infrastructure Engineer |
| 7 | Infrastructure Security Engineer |
| 8 | Site Reliability Engineer |
| 9 | Cloud Infrastructure Architect |

Certificates should require successful practical examinations, not just watching course content.

---

# 16. Capstone Projects

Introduce realistic projects that combine multiple courses.

### Project 1: Production Ubuntu Server

Deploy a production-style Ubuntu server with SSH hardening, firewall rules, Docker, Nginx, PostgreSQL and automated backups.

### Project 2: Proxmox Private Cloud

Build a private cloud using Proxmox with VM templates, API tokens, cloud-init, storage pools and automated provisioning.

### Project 3: Kubernetes Production Cluster

Deploy a multi-node Kubernetes environment with ingress, persistent storage, RBAC, monitoring and automated deployments.

### Project 4: Enterprise Network

Design a segmented enterprise network with VLANs, routing, firewall policies, VPN and load balancing.

### Project 5: Highly Available Application

Build an application architecture with multiple application instances, HAProxy, PostgreSQL replication, monitoring and disaster recovery.

### Project 6: Infrastructure Automation Platform

Build an infrastructure provisioning workflow using Terraform, Ansible, Proxmox API and GitHub Actions.

### Project 7: AI Compute Infrastructure

Deploy an AI inference environment using GPU-enabled infrastructure, model serving, Docker, monitoring and resource isolation.

---

# 17. Administrator and Instructor Management

Create an academy administration section.

Features:

- Create and edit schools.
- Create learning paths.
- Manage courses.
- Manage modules and lessons.
- Upload course materials.
- Create laboratories.
- Configure lab templates.
- Define lab prerequisites.
- Configure grading rules.
- Manage assessments.
- Manage instructors.
- Monitor enrollment.
- Monitor lab resource consumption.
- Review assessment submissions.
- Issue and revoke certificates.
- Manage course publication.

Add a visual course builder with lesson ordering, prerequisite configuration and laboratory attachment.

---

# 18. Infrastructure Resource Governance

Because educational environments consume real compute resources, implement resource management from the beginning.

Features:

- Per-user lab quotas.
- Maximum concurrent labs.
- CPU and memory limits.
- Storage quotas.
- VM expiration.
- Idle environment suspension.
- Automatic cleanup.
- Lab usage history.
- Resource consumption analytics.
- Per-course infrastructure budgets.

Support three lab modes:

1. **Shared simulation:** Lightweight exercises without dedicated VMs.
2. **Disposable environments:** Isolated VMs or containers destroyed after completion.
3. **Persistent environments:** Dedicated lab environments retained for longer learning projects.

The production Proxmox cluster must never be directly exposed to student lab networks.

---

# 19. Technical Architecture

## Backend

Continue using the existing Go backend and established repository/usecase/API architecture.

Introduce modular packages:

- `internal/academy`
- `internal/courses`
- `internal/lessons`
- `internal/labs`
- `internal/labprovisioner`
- `internal/assessment`
- `internal/certification`
- `internal/learningprogress`

Responsibilities:

- Course management.
- Enrollment.
- Learning progression.
- Lab lifecycle.
- Environment provisioning.
- Assessment and grading.
- Certificate issuance.
- Resource governance.

## Frontend

React 19, TypeScript, Vite and Tailwind CSS.

Suggested pages:

- `/dashboard/academy`
- `/dashboard/academy/courses`
- `/dashboard/academy/courses/:slug`
- `/dashboard/academy/learning-paths`
- `/dashboard/academy/learn/:courseId`
- `/dashboard/academy/labs/:labId`
- `/dashboard/academy/certificates`
- `/admin/academy`
- `/admin/academy/courses`
- `/admin/academy/labs`

## Infrastructure

Integrate with:

- Proxmox VE API.
- Existing cloud-init templates.
- Existing VM provisioning engine.
- Docker and Docker Compose.
- k3s and Kubernetes.
- PostgreSQL.
- WebSocket terminal gateway.
- Existing AI Infrastructure Orchestrator.

## Data Model

Introduce:

- `academy_schools`
- `learning_paths`
- `courses`
- `course_prerequisites`
- `course_modules`
- `lessons`
- `lesson_content_blocks`
- `course_enrollments`
- `learning_progress`
- `lab_definitions`
- `lab_sessions`
- `lab_resources`
- `lab_tasks`
- `lab_submissions`
- `lab_assessments`
- `certifications`
- `user_certifications`
- `academy_instructors`

Use versioned migrations and maintain compatibility with the existing PostgreSQL schema.

---

# 20. API Design

Suggested endpoints:

### Courses

- `GET /api/v1/academy/schools`
- `GET /api/v1/academy/courses`
- `GET /api/v1/academy/courses/:id`
- `POST /api/v1/academy/courses/:id/enroll`
- `GET /api/v1/academy/courses/:id/progress`

### Learning

- `GET /api/v1/academy/lessons/:id`
- `POST /api/v1/academy/lessons/:id/complete`
- `GET /api/v1/academy/learning-paths`

### Labs

- `GET /api/v1/academy/labs`
- `POST /api/v1/academy/labs/:id/start`
- `GET /api/v1/academy/labs/sessions/:id`
- `POST /api/v1/academy/labs/sessions/:id/submit`
- `POST /api/v1/academy/labs/sessions/:id/reset`
- `POST /api/v1/academy/labs/sessions/:id/stop`
- `GET /api/v1/academy/labs/sessions/:id/terminal`

### Assessments

- `GET /api/v1/academy/assessments/:id`
- `POST /api/v1/academy/assessments/:id/submit`
- `GET /api/v1/academy/assessments/:id/results`

### Certifications

- `GET /api/v1/academy/certifications`
- `GET /api/v1/academy/certifications/:id`
- `GET /api/v1/academy/certificates/me`

All endpoints must enforce authentication, enrollment, resource ownership and appropriate role permissions.

---

# 21. Implementation Roadmap

## Phase 1 — Academy Foundation

- Academy navigation and dashboard.
- Course catalog.
- School and learning path architecture.
- Course/module/lesson management.
- Enrollment.
- Learning progress tracking.
- Administrator course builder.
- Initial Ubuntu and Proxmox course content.

## Phase 2 — Interactive Linux Laboratories

- Lab definitions and templates.
- Disposable Ubuntu VM provisioning.
- Browser terminal.
- WebSocket gateway.
- Lab task verification.
- Reset and cleanup.
- Automated grading.

## Phase 3 — Proxmox Advanced Laboratories

- Proxmox API laboratory.
- Cloud-init exercises.
- VM templates and cloning.
- Storage exercises.
- Networking laboratories.
- Cluster simulation.
- Backup and recovery exercises.

## Phase 4 — DevOps and Kubernetes

- Docker labs.
- CI/CD laboratories.
- Terraform and Ansible.
- k3s cluster provisioning.
- Kubernetes practical assessments.
- Monitoring environments.

## Phase 5 — AI Learning Assistant

- Context-aware tutor.
- Lab diagnostics.
- AI-generated exercises.
- Progressive hints.
- Architecture explanations.
- Learning recommendations.

## Phase 6 — Professional Certification

- Practical examinations.
- Assessment engine.
- Capstone projects.
- Certificates.
- Skill profiles.
- Learning analytics.

## Phase 7 — Advanced Infrastructure Specializations

- Enterprise networking.
- Storage engineering.
- Infrastructure security.
- SRE.
- Bare-metal engineering.
- Private cloud.
- AI infrastructure.

---

# 22. Non-Functional Requirements

## Security

- Strong tenant isolation.
- No direct host shell access.
- No student access to Proxmox root credentials.
- Restricted lab networking.
- Strict WebSocket authentication.
- Per-session authorization.
- Secure secret injection.
- VM resource limits.
- Command execution isolation.
- Audit logging.
- Automatic cleanup.
- Protection against container escape and VM escape.

## Performance

- Asynchronous lab provisioning.
- Provisioning status through SSE or WebSockets.
- Efficient course content delivery.
- Background assessment workers.
- Concurrent lab capacity management.
- Resource-aware scheduling.

## Reliability

- Recoverable lab sessions.
- Idempotent provisioning operations.
- Provisioning timeout handling.
- Automatic orphan resource cleanup.
- Failed lab recovery.
- Persistent learning progress.
- Database transaction safety.

## Testing

- Unit tests.
- API integration tests.
- Provisioning integration tests.
- Tenant isolation tests.
- Terminal authorization tests.
- Lab grading tests.
- Resource cleanup tests.
- Frontend build and type checks.
- Security regression tests.

---

# 23. Success Metrics

| Metric | Target |
|---|---|
| Course completion tracking | 100% of enrolled courses |
| Lab provisioning success | ≥ 98% |
| Lab resource cleanup | ≥ 99.9% |
| Automated assessment reliability | ≥ 98% |
| Unauthorized cross-tenant access | 0 |
| Persistent progress loss | 0 |
| Course catalog coverage | All 8 core schools |
| Practical assessments | At least one per major course |

---

# 24. Final Product Direction

Nevatal Cloud should become a unified platform combining:

1. **Cloud Infrastructure:** Provision and manage real virtual machines.
2. **Infrastructure Academy:** Learn advanced Linux, Proxmox, DevOps and cloud engineering.
3. **Interactive Labs:** Practice using real infrastructure environments.
4. **AI Engineering Tutor:** Learn, debug and understand infrastructure.
5. **Infrastructure Orchestration:** Automate deployments and complex engineering tasks.
6. **Professional Certification:** Demonstrate practical infrastructure competency.

The ultimate goal is to create an environment where someone can learn Ubuntu administration, build a Proxmox cluster, deploy Kubernetes, configure enterprise networking, implement disaster recovery and operate production-grade infrastructure without leaving Nevatal Cloud.
---

# Addendum: Nevatal Cloud Integrated Learning & Practice Platform

**Status:** Adopted. The Academy is a first-class native module of Nevatal Cloud, not a separate LMS.

## Core product requirement

**Learn → Deploy → Experiment → Validate → Master**

The Academy and the Cloud product share one control plane: authentication, resource inventory, provisioning services, quotas, networking, storage and monitoring. A lesson must be able to launch, inspect and validate the real (or safely simulated) resource from inside the learning experience.

## 1. Course-to-infrastructure integration

Every practical course connects to a Nevatal Cloud capability:

| Course | Integration | Practical result |
|---|---|---|
| Ubuntu Linux | VM provisioning | An Ubuntu server the learner administers |
| Linux Administration | Terminal and VM management | Users, services, permissions and systemd |
| Proxmox VE | Virtualization management | VMs, containers and storage |
| Docker | Container management | Build and deploy containerized applications |
| Kubernetes | VM and network provisioning | Build a cluster |
| Networking | Virtual networks and firewalls | VLANs, routing and firewall rules |
| Storage | Disk and volume management | Partitions, LVM and ZFS |
| Security | Firewalls and access controls | Harden a Linux server |
| DevOps | Git integration and deployment | Build a CI/CD pipeline |
| SRE | Monitoring and observability | Alerts and incident response |

## 2. Integrated learning workflow

1. Learn the concept.
2. Launch the practical environment through Nevatal Cloud (for example Ubuntu Server 24.04 LTS, 2 vCPU · 2 GB RAM · 20 GB disk).
3. Practise inside the integrated terminal.
4. Complete the assignment.
5. Receive automated validation of configuration, service state, permissions and outputs.
6. Record progress and unlock the next lesson.

## 3. Shared cloud resource management

The **My Learning Environments** page shows every VM/container created through courses. Learners can open terminals, monitor CPU/RAM/disk/network, extend duration, restart, terminate, reconnect to unfinished assignments, save persistent environments, and convert eligible lab resources into regular cloud resources subject to permissions and billing rules.

Every resource carries owner, course, lesson, lab session, quota and expiration metadata.

| Type | Purpose | Lifecycle |
|---|---|---|
| Temporary lab | Quick exercises | Automatically expires |
| Persistent lab | Multi-day projects | Retained until deleted/expired |
| Production resource | Real cloud workloads | Managed independently of course lifecycle |

Production resources are never automatically deleted when a course ends.

## 4. Proxmox integration

Proxmox labs use isolated resource pools, scoped API credentials, segmented lab networks and an approved academy template. Nested virtualization/dedicated hardware labs require a compatibility check before being offered. The production Proxmox host and its administrative credentials are never exposed to learners.

## 5. Unified navigation

Nevatal Cloud navigation includes Overview, Cloud Resources, Academy, My Labs, Networking, Storage, Monitoring, Certifications and AI Tutor. Academy is also reachable from the cloud resource dashboard, and courses expose relevant resources without forcing users to leave the learning experience.

## 6. Architecture requirements

Extend the existing backend. Core modules: `academy`, `learning`, `labs`, `labprovisioner`, `resources`, `labtemplates`, `assessment`, `quotas`, `certification`, `tutor`.

`labprovisioner` calls the existing provisioning services; it does not create a parallel Proxmox client or duplicate resource lifecycle logic. The Proxmox-backed provisioner reuses the shared `internal/proxmox` client; the shared `Instance` inventory is used for cloud conversion.

Suggested endpoints (implemented, with aliases retained for the original PRD):

```
/api/v1/academy/courses
/api/v1/academy/courses/{courseId}/lessons
/api/v1/academy/enrollments
/api/v1/academy/progress

/api/v1/academy/labs
/api/v1/academy/labs/{labId}/launch
/api/v1/academy/lab-sessions/{sessionId}
/api/v1/academy/lab-sessions/{sessionId}/validate
/api/v1/academy/lab-sessions/{sessionId}/reset
/api/v1/academy/lab-sessions/{sessionId}/terminate

/api/v1/academy/my-environments
/api/v1/academy/my-environments/{resourceId}
/api/v1/academy/my-environments/{resourceId}/extend
```

## 7. Additional advanced features

- Infrastructure-as-Code assignments using Terraform, Ansible and cloud-init.
- Scenario-based troubleshooting with intentionally broken environments.
- Checkpoint/snapshot system before advanced exercises.
- AI debugging that analyzes terminal output and infrastructure state without revealing the solution immediately.
- Real-world capstones.
- Learning paths across Linux, virtualization, networking, DevOps and SRE.
- Resource-aware lab scheduling and capacity rejection with clear retry guidance.
- Instructor-created labs and versioned lab templates.
- Verified instructor template publishing (future marketplace).

## 8. Revised priorities

| Phase | Deliverable | Priority |
|---|---|---|
| 1 | Shared Academy and Cloud authentication/resource integration | Critical |
| 2 | Course catalog, lessons and learning progress | Critical |
| 3 | Lab templates and VM/container provisioning integration | Critical |
| 4 | Browser terminal and interactive Ubuntu labs | Critical |
| 5 | Automated validation and lab lifecycle management | Critical |
| 6 | Proxmox practical labs and nested virtualization support | High |
| 7 | Docker, networking, storage and Kubernetes labs | High |
| 8 | AI tutor, troubleshooting and capstone projects | High |
| 9 | Certifications, instructor tools and lab marketplace | Medium |

**Acceptance criteria:** A user can enroll in an Ubuntu course, launch an Ubuntu VM using their Nevatal Cloud account, access its terminal, complete a practical assignment, receive automated validation, stop and resume the environment, and see course progress updated — all without leaving Nevatal Cloud.
