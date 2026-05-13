# Kubernetes (Bangla)

> Docker container scale করার orchestrator। বড় production setup এ।

## কী

K8s container গুলো manage করে:
- Auto-restart on crash
- Scale up/down (1 → 10 instance)
- Load balance
- Rolling update (zero downtime)

## Cluster structure

```
Cluster
├── Master (control plane)
│   ├── API server
│   ├── Scheduler
│   └── etcd (state)
└── Workers (nodes)
    └── Pods (containers)
```

## Core objects

| Object | কী |
|---|---|
| **Pod** | এক বা একাধিক container (smallest unit) |
| **Deployment** | Pod এর desired state ("3 replica চাই") |
| **Service** | Stable IP/DNS for pods |
| **Ingress** | External HTTP routing |
| **ConfigMap** | config |
| **Secret** | password/token |
| **Volume** | storage |

## Deployment yaml

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: hms-web }
spec:
  replicas: 3
  selector:
    matchLabels: { app: hms-web }
  template:
    metadata:
      labels: { app: hms-web }
    spec:
      containers:
      - name: web
        image: myorg/hms:v1.2
        ports: [{ containerPort: 80 }]
        env:
        - name: ConnectionStrings__Default
          valueFrom:
            secretKeyRef: { name: db-secret, key: conn }
```

## Service

```yaml
apiVersion: v1
kind: Service
metadata: { name: hms-web }
spec:
  selector: { app: hms-web }
  ports: [{ port: 80, targetPort: 80 }]
  type: ClusterIP    # internal | LoadBalancer | NodePort
```

## Commands (kubectl)

```bash
kubectl apply -f deployment.yaml
kubectl get pods
kubectl get svc
kubectl logs hms-web-abc123 -f
kubectl exec -it hms-web-abc123 -- bash
kubectl delete -f deployment.yaml
kubectl rollout status deployment/hms-web
kubectl rollout undo deployment/hms-web
```

## Scaling

```bash
kubectl scale deployment hms-web --replicas=10
```

Or HPA (auto):
```yaml
kind: HorizontalPodAutoscaler
spec:
  minReplicas: 2
  maxReplicas: 10
  targetCPUUtilizationPercentage: 70
```

## Liveness vs Readiness probe

- **Liveness**: app alive? fail → restart
- **Readiness**: traffic নিতে ready? fail → service থেকে remove (no restart)

```yaml
livenessProbe:
  httpGet: { path: /health, port: 80 }
readinessProbe:
  httpGet: { path: /ready, port: 80 }
```

## Secrets

```bash
kubectl create secret generic db-secret --from-literal=conn="Server=..."
```

Base64 encoded, encryption-at-rest enable করতে হয় separately।

## Helm — package manager

Reusable chart:
```bash
helm install hms ./hms-chart
helm upgrade hms ./hms-chart --set image.tag=v1.3
```

## Local K8s

- **Minikube** / **Kind** — laptop এ test cluster
- **Docker Desktop** — K8s built-in

## Common mistake

- No resource limits — single pod entire node খেয়ে ফেলে
- `latest` tag — rollback অসম্ভব
- No probe — broken pod traffic পায়
- Secret git এ — sealed-secrets/Vault use
- 1 replica — pod crash মানে downtime

## পরবর্তী

- [DEVOPS-05-CICD-BANGLA.md](DEVOPS-05-CICD-BANGLA.md)
