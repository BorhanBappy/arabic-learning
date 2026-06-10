# DevOps — Complete Guide (Basics → Advanced)

> A single, self-contained roadmap for learning DevOps from the ground up.
> Read top to bottom the first time; use it as a reference afterward.
> Each section has **concepts → commands → a hands-on exercise**.

---

## Table of Contents

1. [What is DevOps?](#1-what-is-devops)
2. [The Linux Foundation](#2-the-linux-foundation)
3. [Shell Scripting & Automation](#3-shell-scripting--automation)
4. [Networking Essentials](#4-networking-essentials)
5. [Version Control with Git](#5-version-control-with-git)
6. [Containers with Docker](#6-containers-with-docker)
7. [Docker Compose — Multi-Container Apps](#7-docker-compose--multi-container-apps)
8. [Container Orchestration with Kubernetes](#8-container-orchestration-with-kubernetes)
9. [CI/CD Pipelines](#9-cicd-pipelines)
10. [Infrastructure as Code (IaC)](#10-infrastructure-as-code-iac)
11. [Configuration Management](#11-configuration-management)
12. [Cloud Fundamentals](#12-cloud-fundamentals)
13. [Observability — Logging, Metrics, Tracing](#13-observability--logging-metrics-tracing)
14. [Security & DevSecOps](#14-security--devsecops)
15. [Site Reliability Engineering (SRE)](#15-site-reliability-engineering-sre)
16. [Incident Management](#16-incident-management)
17. [A Realistic End-to-End Project](#17-a-realistic-end-to-end-project)
18. [Learning Roadmap & Next Steps](#18-learning-roadmap--next-steps)

---

## 1. What is DevOps?

DevOps is a **culture and set of practices** that shortens the gap between writing
code (Dev) and running it in production (Ops). The goal: ship software **fast,
frequently, and reliably**.

### The core ideas

| Principle | What it means in practice |
|-----------|---------------------------|
| **Automation** | If you do it twice, script it. Build, test, deploy — all automated. |
| **CI/CD** | Every commit is automatically built, tested, and (optionally) deployed. |
| **Infrastructure as Code** | Servers and networks are defined in version-controlled files, not clicked by hand. |
| **Observability** | You can answer "what is happening right now?" from dashboards and logs. |
| **Feedback loops** | Failures are detected early and fed back to developers quickly. |
| **Shared ownership** | "You build it, you run it." Devs care about production. |

### The DevOps lifecycle

```
Plan → Code → Build → Test → Release → Deploy → Operate → Monitor
  ↑                                                            |
  └──────────────────── feedback ─────────────────────────────┘
```

### Mindset shift

- **Blameless culture** — incidents are learning opportunities, not witch hunts.
- **Small batches** — deploy small changes often; they are easier to debug.
- **Measure everything** — you cannot improve what you don't measure.

---

## 2. The Linux Foundation

Most servers run Linux. Fluency here is non-negotiable.

### Filesystem layout

```
/          root of everything
/etc       configuration files
/var/log   logs
/home      user home directories
/opt       optionally-installed software
/tmp       temporary files (cleared on reboot)
/usr       user binaries and libraries
```

### Everyday commands

```bash
pwd                       # where am I
ls -la                    # list all (including hidden)
cd /var/log               # change directory
cat file.txt              # print a file
less file.txt             # page through a file (q to quit)
head -20 file             # first 20 lines
tail -f app.log           # follow a log live
grep "error" app.log      # search inside files
find / -name "*.conf"     # find files by name
du -sh *                  # directory sizes
df -h                     # disk free space
```

### Permissions

```
-rwxr-xr--   owner group other
 ||| || ||
 rwx r-x r--
```

- `r=4  w=2  x=1`
- `chmod 755 file` → owner `rwx`, group `r-x`, other `r-x`
- `chown user:group file` → change ownership

### Processes & services

```bash
ps aux                    # all processes
ps aux | grep nginx       # filter
top / htop                # live process monitor
kill 1234                 # graceful kill by PID
kill -9 1234              # force kill

systemctl status nginx    # service status
systemctl restart nginx   # restart
systemctl enable nginx    # auto-start on boot
journalctl -u nginx -f    # follow a service's logs
```

> **Exercise:** Spin up a free Linux VM (or WSL on Windows). Create a user,
> install `nginx`, start it, and confirm it serves a page on `localhost`.

---

## 3. Shell Scripting & Automation

A shell script is just commands saved in a file. Automation starts here.

```bash
#!/usr/bin/env bash
set -euo pipefail          # exit on error, undefined var, pipe failure

NAME="${1:-world}"         # first arg, default "world"

echo "Hello, ${NAME}"

for f in *.log; do
  echo "Compressing $f"
  gzip "$f"
done

if [[ -f /etc/nginx/nginx.conf ]]; then
  echo "nginx is installed"
fi
```

### Key habits

- `set -euo pipefail` at the top of every script — fail loudly, not silently.
- Quote your variables: `"$var"` not `$var`.
- Use functions for anything reused.
- Make scripts **idempotent** — running twice does no harm.

> **Exercise:** Write a `backup.sh` that tars a directory, timestamps the archive,
> and deletes backups older than 7 days. Schedule it with `cron`.

```bash
# crontab -e  →  run backup at 2am daily
0 2 * * *  /home/user/backup.sh
```

---

## 4. Networking Essentials

You cannot debug production without understanding the network.

| Concept | Summary |
|---------|---------|
| **IP address** | Identifies a machine (`192.168.1.10`, or IPv6). |
| **Port** | Identifies a service on a machine (`:80` HTTP, `:443` HTTPS, `:22` SSH). |
| **DNS** | Translates names (`example.com`) to IPs. |
| **TCP vs UDP** | TCP = reliable/ordered; UDP = fast/lossy. |
| **HTTP/HTTPS** | The web protocol; HTTPS adds TLS encryption. |
| **Load balancer** | Spreads traffic across many servers. |
| **Firewall** | Allows/denies traffic by IP/port. |

### Troubleshooting toolkit

```bash
ping example.com          # is the host reachable?
curl -v https://api.x.com # full request/response detail
dig example.com           # DNS lookup
nslookup example.com      # DNS lookup (alt)
ss -tulpn                 # which ports are listening
traceroute example.com    # path packets take
netstat -an | grep 443    # connections on a port
```

> **Exercise:** Run `curl -v https://github.com`. Identify the DNS resolution,
> the TLS handshake, the request headers, and the response status line.

---

## 5. Version Control with Git

Git tracks every change and enables collaboration. It is the backbone of CI/CD.

### Core workflow

```bash
git init                      # start a repo
git clone <url>               # copy a remote repo
git status                    # what changed
git add .                     # stage changes
git commit -m "message"       # save a snapshot
git push origin main          # send to remote
git pull                      # fetch + merge remote changes
```

### Branching

```bash
git checkout -b feature/login # create + switch to a branch
git merge feature/login       # merge into current branch
git rebase main               # replay commits on top of main
git log --oneline --graph     # visualize history
```

### Good practices

- One logical change per commit; write meaningful messages.
- Use **feature branches** + **pull requests** for review.
- Adopt a branching model (GitHub Flow is simplest: branch → PR → merge → deploy).
- Never commit secrets. Use `.gitignore` and a secrets manager.

> **Exercise:** Fork a repo, create a branch, make a change, open a pull request,
> and merge it after a self-review.

---

## 6. Containers with Docker

A container packages an app **with its dependencies** so it runs identically
everywhere. Lighter than a VM because it shares the host kernel.

### Mental model

```
Image      = a frozen template (read-only)
Container  = a running instance of an image
Registry   = where images are stored (Docker Hub, ECR, GHCR)
```

### Essential commands

```bash
docker build -t myapp:1.0 .       # build image from Dockerfile
docker run -d -p 8080:80 myapp    # run, map host:container port
docker ps                         # running containers
docker logs -f <id>               # follow container logs
docker exec -it <id> sh           # shell inside a container
docker stop <id> / docker rm <id> # stop / remove
docker images                     # local images
docker push myapp:1.0             # send to a registry
```

### A real Dockerfile (multi-stage)

```dockerfile
# ---- build stage ----
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- runtime stage ----
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Best practices

- Use **small base images** (`alpine`, `distroless`).
- **Multi-stage builds** to keep final images lean.
- Order layers from least- to most-frequently-changed (cache efficiency).
- One process per container.
- Never bake secrets into images — pass them at runtime.
- Add a `.dockerignore` (exclude `node_modules`, `.git`, etc.).

> **Exercise:** Containerize a simple web app. Build it, run it, and reach it in a
> browser. Then shrink the image with a multi-stage build.

---

## 7. Docker Compose — Multi-Container Apps

Real apps have multiple services (web + database + cache). Compose defines them
all in one YAML file.

```yaml
# docker-compose.yml
services:
  web:
    build: .
    ports:
      - "8080:80"
    environment:
      - DB_HOST=db
    depends_on:
      - db

  db:
    image: postgres:16
    environment:
      - POSTGRES_PASSWORD=secret
    volumes:
      - dbdata:/var/lib/postgresql/data

  cache:
    image: redis:7

volumes:
  dbdata:
```

```bash
docker compose up -d        # start everything
docker compose ps           # status
docker compose logs -f web  # follow one service
docker compose down         # stop and remove
docker compose down -v      # also remove volumes
```

> **Exercise:** Run a web app + Postgres + Redis with Compose. Confirm the web
> service can talk to the database by service name (`db`).

---

## 8. Container Orchestration with Kubernetes

When you have many containers across many machines, you need an orchestrator.
Kubernetes (K8s) schedules, scales, heals, and networks containers.

### Core objects

| Object | Purpose |
|--------|---------|
| **Pod** | Smallest unit — one or more containers that run together. |
| **Deployment** | Manages replicas of pods; handles rolling updates. |
| **Service** | Stable network endpoint for a set of pods. |
| **Ingress** | Routes external HTTP traffic to services. |
| **ConfigMap / Secret** | Inject configuration / sensitive data. |
| **Namespace** | Logical isolation within a cluster. |
| **PersistentVolume** | Durable storage for stateful workloads. |

### A Deployment + Service

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: web
          image: myapp:1.0
          ports:
            - containerPort: 80
          resources:
            requests: { cpu: "100m", memory: "128Mi" }
            limits:   { cpu: "500m", memory: "256Mi" }
          readinessProbe:
            httpGet: { path: /health, port: 80 }
---
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector: { app: web }
  ports:
    - port: 80
      targetPort: 80
  type: ClusterIP
```

### Daily kubectl

```bash
kubectl get pods                    # list pods
kubectl get all                     # everything in namespace
kubectl describe pod <name>         # detailed status / events
kubectl logs -f <pod>               # follow logs
kubectl exec -it <pod> -- sh        # shell into a pod
kubectl apply -f deploy.yaml        # create/update from file
kubectl rollout status deploy/web   # watch a rollout
kubectl rollout undo deploy/web     # roll back
kubectl scale deploy/web --replicas=5
```

### Going further

- **Helm** — package manager for K8s (templated, versioned releases).
- **Horizontal Pod Autoscaler** — scale on CPU/memory/custom metrics.
- **Self-healing** — K8s restarts crashed pods automatically via probes.

> **Exercise:** Install `minikube` or `kind`. Deploy the manifest above, scale it
> to 5 replicas, then trigger a rolling update by changing the image tag.

---

## 9. CI/CD Pipelines

**CI (Continuous Integration):** every commit is automatically built and tested.
**CD (Continuous Delivery/Deployment):** passing builds are automatically released.

### A typical pipeline

```
commit → checkout → install → lint → test → build → scan → push image → deploy
```

### GitHub Actions example

```yaml
# .github/workflows/ci.yml
name: CI/CD
on:
  push:
    branches: [ main ]

jobs:
  build-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build

  docker:
    needs: build-test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build & push image
        run: |
          docker build -t ghcr.io/${{ github.repository }}:${{ github.sha }} .
          echo "${{ secrets.GHCR_TOKEN }}" | docker login ghcr.io -u ${{ github.actor }} --password-stdin
          docker push ghcr.io/${{ github.repository }}:${{ github.sha }}
```

### Deployment strategies

| Strategy | How it works |
|----------|--------------|
| **Rolling** | Replace instances gradually. Default in K8s. |
| **Blue/Green** | Run two environments; switch traffic instantly. |
| **Canary** | Send a small % of traffic to the new version first. |

### Principles

- Keep pipelines **fast** (parallelize, cache dependencies).
- **Fail fast** — run cheap checks (lint) before expensive ones (e2e tests).
- Store secrets in the CI provider's secret store, never in the repo.
- Make deploys **repeatable and reversible**.

> **Exercise:** Add a CI workflow to a repo that runs tests on every push and
> builds a Docker image on merges to `main`.

---

## 10. Infrastructure as Code (IaC)

Define infrastructure in version-controlled files instead of clicking in a console.
Terraform is the most popular tool.

```hcl
# main.tf
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
}

provider "aws" {
  region = "us-east-1"
}

resource "aws_instance" "web" {
  ami           = "ami-0abcdef1234567890"
  instance_type = "t3.micro"
  tags = { Name = "web-server" }
}
```

```bash
terraform init       # download providers
terraform plan       # preview changes (dry run)
terraform apply      # make it real
terraform destroy    # tear it down
```

### Principles

- **Declarative** — you describe the desired end state; the tool figures out how.
- **State** — Terraform tracks what it created. Store state remotely (S3 + locking).
- **Modules** — reusable, parameterized building blocks.
- **Plan before apply** — always review the diff.
- Keep IaC in Git; review changes via pull requests.

> **Exercise:** Use Terraform to create a single cloud VM, then destroy it. Inspect
> the state file to see what it tracked.

---

## 11. Configuration Management

Once servers exist, you need to configure them consistently. Tools: **Ansible**,
Chef, Puppet, Salt. Ansible is agentless and the easiest to start with.

```yaml
# playbook.yml
- hosts: webservers
  become: true
  tasks:
    - name: Install nginx
      apt:
        name: nginx
        state: present
        update_cache: true

    - name: Start and enable nginx
      service:
        name: nginx
        state: started
        enabled: true

    - name: Deploy config
      copy:
        src: nginx.conf
        dest: /etc/nginx/nginx.conf
      notify: restart nginx

  handlers:
    - name: restart nginx
      service: { name: nginx, state: restarted }
```

```bash
ansible-playbook -i inventory playbook.yml
```

> **IaC vs Config Management:** IaC *creates* infrastructure (VMs, networks);
> config management *configures* what runs on it. They complement each other.

---

## 12. Cloud Fundamentals

The big three: **AWS**, **Azure**, **Google Cloud**. Concepts transfer between them.

### Service categories

| Category | AWS example | What it is |
|----------|-------------|------------|
| **Compute** | EC2 | Virtual machines |
| **Serverless** | Lambda | Run code without managing servers |
| **Containers** | ECS / EKS | Managed Docker / Kubernetes |
| **Storage** | S3 | Object storage |
| **Database** | RDS | Managed relational DB |
| **Networking** | VPC | Private virtual network |
| **CDN** | CloudFront | Edge content delivery |
| **Identity** | IAM | Users, roles, permissions |

### Core principles

- **Pay-as-you-go** — you rent capacity; turn off what you don't use.
- **Regions & Availability Zones** — deploy across AZs for high availability.
- **Shared responsibility** — the cloud secures the infrastructure; *you* secure
  your data, access, and configuration.
- **Least privilege IAM** — grant the minimum permissions needed.
- **Tag everything** — for cost tracking and ownership.

> **Exercise:** In a free-tier account, launch a VM, attach object storage, and
> set an IAM policy that grants read-only access to one bucket.

---

## 13. Observability — Logging, Metrics, Tracing

You can't operate what you can't see. Observability has three pillars.

| Pillar | Question it answers | Tools |
|--------|---------------------|-------|
| **Logs** | What happened? | ELK / Loki / CloudWatch |
| **Metrics** | How much / how fast? | Prometheus + Grafana |
| **Traces** | Where did the request spend time? | Jaeger / OpenTelemetry |

### Metrics with Prometheus

Prometheus scrapes numeric metrics from your apps; Grafana visualizes them.

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'myapp'
    static_configs:
      - targets: ['myapp:8080']
```

### What to monitor — the "Four Golden Signals"

1. **Latency** — how long requests take.
2. **Traffic** — how many requests.
3. **Errors** — rate of failed requests.
4. **Saturation** — how full your resources are (CPU, memory, disk).

### Alerting

- Alert on **symptoms** (users affected), not just causes.
- Every alert must be **actionable** — no alert fatigue.
- Define **SLIs / SLOs** (see SRE section).

> **Exercise:** Run Prometheus + Grafana with Docker Compose. Scrape a sample app,
> build a dashboard for request rate and error rate, and create one alert rule.

---

## 14. Security & DevSecOps

Security is everyone's job, integrated into the pipeline ("shift left").

### Practical checklist

- **Secrets management** — never in code. Use Vault, AWS Secrets Manager, or
  sealed secrets. Rotate regularly.
- **Least privilege** — minimal IAM roles, minimal container capabilities,
  non-root users in containers.
- **Image scanning** — scan for CVEs (`trivy`, `grype`) in CI.
- **Dependency scanning** — `npm audit`, Dependabot, Snyk.
- **Network policies** — restrict pod-to-pod and ingress/egress traffic.
- **TLS everywhere** — encrypt traffic in transit.
- **SAST / DAST** — static and dynamic application security testing in the pipeline.
- **Audit logging** — record who did what, when.

```bash
trivy image myapp:1.0     # scan an image for vulnerabilities
npm audit --production    # check dependencies
```

### Container hardening

```dockerfile
FROM node:20-alpine
RUN addgroup -S app && adduser -S app -G app
USER app                  # don't run as root
```

> **Exercise:** Add a `trivy` image scan step to your CI pipeline and fail the
> build on HIGH/CRITICAL vulnerabilities.

---

## 15. Site Reliability Engineering (SRE)

SRE is Google's discipline for running reliable systems at scale. It applies
engineering to operations.

### Key concepts

| Term | Meaning |
|------|---------|
| **SLI** | Service Level *Indicator* — a measured value (e.g. % of fast requests). |
| **SLO** | Service Level *Objective* — your target (e.g. 99.9% under 300ms). |
| **SLA** | Service Level *Agreement* — contractual promise to customers. |
| **Error budget** | `100% − SLO`. How much unreliability you can "spend". |
| **Toil** | Manual, repetitive ops work. SRE aims to automate it away. |

### The error-budget idea

If your SLO is 99.9% uptime, you have a **0.1% error budget** (~43 min/month).
- Budget remaining → ship features faster.
- Budget exhausted → freeze releases, focus on reliability.

This turns the dev-vs-ops tension into a shared, data-driven decision.

> **Exercise:** Define one SLI and SLO for a service you run (e.g. "99% of API
> requests complete in under 500ms"). Calculate the monthly error budget.

---

## 16. Incident Management

When (not if) something breaks, a calm process beats panic.

### The lifecycle

```
Detect → Triage → Mitigate → Resolve → Postmortem
```

1. **Detect** — alerts fire, or a user reports an issue.
2. **Triage** — assess severity and impact. Assign an incident commander.
3. **Mitigate** — stop the bleeding first (roll back, scale up, failover).
4. **Resolve** — fix the root cause once the fire is out.
5. **Postmortem** — write a **blameless** report.

### Quick mitigation moves

```bash
kubectl rollout undo deploy/web      # roll back a bad deploy
kubectl scale deploy/web --replicas=10  # absorb a traffic spike
systemctl restart myservice          # restart a stuck service
```

### Blameless postmortem template

- **Summary** — what happened, in one paragraph.
- **Impact** — who/what was affected and for how long.
- **Timeline** — key events with timestamps.
- **Root cause** — the actual underlying issue.
- **Action items** — concrete fixes with owners and due dates.

> **Rule:** Blame the *system and process*, not the person. People act in good
> faith with the information they had.

> **Exercise:** Take a past outage (real or imagined) and write a one-page
> blameless postmortem using the template above.

---

## 17. A Realistic End-to-End Project

Tie it all together. Build and operate a small service the "DevOps way."

### The pipeline you'll build

```
┌─────────┐   ┌──────────┐   ┌──────────┐   ┌──────────────┐   ┌────────────┐
│  Git    │──▶│ CI: test │──▶│ Build &  │──▶│ Deploy to    │──▶│ Monitor &  │
│ commit  │   │ + lint   │   │ scan img │   │ Kubernetes   │   │ alert      │
└─────────┘   └──────────┘   └──────────┘   └──────────────┘   └────────────┘
```

### Steps

1. **Code** — a small web API with a `/health` endpoint.
2. **Containerize** — multi-stage Dockerfile, non-root user, `.dockerignore`.
3. **CI** — GitHub Actions: lint → test → build → `trivy` scan → push image.
4. **Provision** — Terraform creates the cluster / VM and networking.
5. **Deploy** — Kubernetes Deployment + Service + Ingress, with readiness probes.
6. **Observe** — Prometheus scrapes metrics; Grafana dashboard; one alert rule.
7. **Operate** — practice a rolling update and a rollback; write a postmortem for
   a simulated failure.

### Success criteria

- A `git push` to `main` results in an automatic, tested, scanned deployment.
- The service self-heals when a pod is killed.
- A dashboard shows request rate, latency, and errors.
- You can roll back to the previous version in under a minute.

---

## 18. Learning Roadmap & Next Steps

### Suggested order (each builds on the last)

```
1. Linux + Shell        ← foundation
2. Networking + Git     ← collaboration & debugging
3. Docker + Compose     ← packaging
4. CI/CD                ← automation
5. Kubernetes           ← orchestration
6. Terraform + Cloud    ← infrastructure
7. Observability        ← operating
8. Security + SRE       ← maturity
```

### Habits of strong DevOps engineers

- **Automate relentlessly** — every manual step is a future incident.
- **Document as you go** — runbooks save you at 3am.
- **Read the logs first** — most answers are already there.
- **Keep everything in Git** — code, config, infra, pipelines.
- **Practice failure** — break things on purpose (chaos engineering) to build resilience.
- **Stay curious** — the tooling changes; the principles don't.

### Where to go deeper

- **Certifications:** AWS Solutions Architect, CKA (Certified Kubernetes Admin),
  HashiCorp Terraform Associate.
- **Books:** *The Phoenix Project*, *The DevOps Handbook*, *Site Reliability
  Engineering* (Google).
- **Practice:** Build real projects, contribute to open source, run a homelab.

---

> **Remember:** DevOps is not a tool you install — it's a way of working.
> The tools change every few years; the principles (automation, fast feedback,
> shared ownership, measurement) endure. Master the principles.

*Happy shipping. 🚀*
