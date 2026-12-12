# Advanced Infrastructure Academy

The Academy is a native Nevatal Cloud module. Courses, laboratories, cloud
resources, quotas, the terminal, assessments, certifications and the AI tutor
share the control plane's authentication and provisioning services.

## Experience

```
Learn -> Deploy -> Experiment -> Validate -> Master
```

- `/dashboard/academy` — learning dashboard
- `/dashboard/academy/courses` — catalog and filters
- `/dashboard/academy/courses/:slug` — syllabus, labs, assessments
- `/dashboard/academy/learning-paths` — cross-course paths
- `/dashboard/academy/learn/:courseSlug` — lesson player + AI tutor
- `/dashboard/academy/labs/:labSlug` — instructions, tasks, terminal, checkpoints
- `/dashboard/academy/environments` — My Learning Environments (extend/restart/terminate/convert)
- `/dashboard/academy/certificates` — certification paths, issued certificates, verification
- `/dashboard/academy/tutor` — context-aware AI tutor
- `/admin/academy` — analytics, course builder, lab builder, instructors

## Backend modules

| Package | Responsibility |
|---|---|
| `internal/models/academy.go` | schools, paths, courses, modules, lessons, progress, labs, sessions, resources, tasks, submissions, assessments, certificates, instructors, quotas, usage, checkpoints |
| `internal/repository/academy.go` | persistence and aggregate queries |
| `internal/academy` | seeded catalog, simulator, grading, certification rules, terminal tokens, AI safety, tutor prompts |
| `internal/labprovisioner` | simulation and Proxmox-backed environment lifecycle |
| `internal/usecase/academy*.go` | courses, labs, assessments, certification, tutor, administration, seeding |
| `internal/api/handler/academy*.go` | REST handlers and the WebSocket terminal gateway |

`labprovisioner` is the only code allowed to create laboratory environments. It
uses the shared `internal/proxmox` client and configured academy node/template;
it never builds a second Proxmox client. Real lab VMs can be adopted into the
shared `instances` inventory through the conversion endpoint.

## Data and lifecycle

- Course completion is computed from completed lessons.
- Certifications additionally require passed practical assessments and passed
  laboratories at or above the configured minimum score.
- Lab sessions store `state` (simulation), provisioning steps, task results and
  terminal-token digest. Session state persists every command, so a reconnect
  resumes the environment.
- Disposable labs are destroyed on termination/expiry; persistent and converted
  environments keep their resources.
- The janitor expires sessions, suspends idle environments and records usage.

## Lab providers

| Provider | Use |
|---|---|
| `simulation` | Safe, isolated, state-based environment. No host or hypervisor process. Default in demo mode and for shared-simulation labs. |
| `proxmox` | Clones an approved academy template on the academy node, applies CPU/RAM/cloud-init, starts the VM and runs terminal commands through the QEMU guest agent inside that VM only. |

Set `ACADEMY_LAB_PROVIDER=auto|simulation|proxmox`. Real lab VMs are enabled
only when `ACADEMY_NODE` is explicitly set to a dedicated academy node; without
it the simulation provider stays active. Demo mode and the simulated hypervisor
always use `simulation`. The production Proxmox API and root credentials are
never sent to learners. The `network_policy` field records the isolation intent;
the academy node/bridge and firewall must enforce it (use a dedicated bridge or
SDN VNet and deny learner access to the production VLANs).

## Terminal security

1. `GET /academy/labs/sessions/:id/terminal` issues an HMAC token bound to the
   session, user and expiry (default 10 minutes).
2. The terminal page opens the WebSocket with the token in the
   `Sec-WebSocket-Protocol` header (`nevatal.tty`, `<token>`); the gateway
   authenticates it against the signature and the stored digest, then checks
   session ownership, status and expiry. Tokens never appear in URLs or access
   logs. A deprecated query-string fallback exists for simple clients.
3. Commands are rate-limited (40 per 10 seconds), length-limited, and executed
   only by the session's provisioner. Simulation commands mutate a private JSON
   document; Proxmox commands run inside the lab VM via the guest agent.
4. Terminal tokens never grant access to the hypervisor or another tenant.

## Automated grading

Tasks are verified against final state, not command history.

| `verification_type` | Rule |
|---|---|
| `state` | file, file mode/absence, service active/enabled, user/groups, package, firewall, sysctl, container, docker network, pod/deployment/node, ZFS pool/dataset, namespace, Terraform, Ansible |
| `answer` | accepted values (case-insensitive, normalized) |
| `output` | expected output pattern (supplementary evidence) |
| `manual` | instructor review |

The seeded catalog uses `state` rules that map to the simulator and to
read-only probes for Proxmox labs. Multiple valid implementations are accepted
because grading inspects the end state.

## AI tutor safety

- The tutor reads only authorized course, lesson, lab and session context.
- It never executes commands. Suggested commands are classified as
  `read_only`, `reversible`, `resource_intensive` or `destructive`.
- Infrastructure mutations must follow the existing orchestrator's plan,
  validation and approval model.
- Without an OpenRouter key the tutor falls back to deterministic, grounded
  guidance so the academy remains usable.

## Resource governance

Defaults are configurable through `ACADEMY_*` environment variables:
concurrent labs, CPU, memory, disk, session hours, idle timeout, janitor
interval, terminal token TTL and terminal line length. Per-user overrides live
in `academy_lab_quotas`. Usage events feed the admin analytics endpoint.

## Seeded catalog

The seeder installs all eight schools plus advanced specializations and seven
capstone projects: Linux, Proxmox, DevOps, Kubernetes, Networking, Storage and
Databases, Security, and SRE. It is idempotent by slug and never overwrites
learner progress. `POST /api/v1/admin/academy/seed` refreshes it manually.

## Environment

See `.env.example`. Key settings:

```env
ACADEMY_ENABLED=true
ACADEMY_LAB_PROVIDER=auto
ACADEMY_NODE=pve-node
ACADEMY_TEMPLATE_VMID=9000
ACADEMY_MAX_CONCURRENT_LABS=2
ACADEMY_SESSION_HOURS=4
ACADEMY_IDLE_MINUTES=20
ACADEMY_TERMINAL_TOKEN_SECONDS=600
```

## Verification

```bash
cd backend && go test ./...
cd frontend && npm run build
```

The tests cover state grading, answer grading, quiz grading, certification
requirements, terminal-token binding, command-risk classification and the
simulator (users, services, storage, Kubernetes, Terraform, Ansible and
namespaces).