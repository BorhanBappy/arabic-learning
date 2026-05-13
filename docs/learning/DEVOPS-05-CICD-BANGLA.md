# CI/CD Pipelines (Bangla)

> Code push → test → build → deploy। সব automatic।

## শব্দ

- **CI** (Continuous Integration): code push হলে auto-build + test
- **CD** (Continuous Delivery): test pass হলে artifact ready
- **CD** (Continuous Deployment): artifact auto-deploy production এ

## Pipeline stages

```
Commit → Lint → Build → Unit Test → Integration Test → Package → Deploy(staging) → E2E → Deploy(prod)
```

## GitHub Actions example (.NET)

`.github/workflows/ci.yml`:
```yaml
name: CI
on:
  push: { branches: [main, dev2] }
  pull_request:
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-dotnet@v4
        with: { dotnet-version: 8.0.x }
      - run: dotnet restore
      - run: dotnet build --no-restore
      - run: dotnet test --no-build --verbosity normal
```

## Docker image build + push

```yaml
- uses: docker/login-action@v3
  with:
    username: ${{ secrets.DOCKER_USER }}
    password: ${{ secrets.DOCKER_PASS }}
- uses: docker/build-push-action@v5
  with:
    push: true
    tags: myorg/hms:${{ github.sha }}
```

## Deploy step (K8s)

```yaml
- uses: azure/k8s-set-context@v3
  with: { kubeconfig: ${{ secrets.KUBECONFIG }} }
- run: |
    kubectl set image deployment/hms-web web=myorg/hms:${{ github.sha }}
    kubectl rollout status deployment/hms-web
```

## Environments + approval

```yaml
deploy-prod:
  environment: production    # GitHub UI তে approver লাগে
  steps: ...
```

## Secrets

GitHub repo settings → Secrets → DOCKER_PASS, KUBECONFIG ইত্যাদি।

Code এ:
```yaml
- run: echo ${{ secrets.DOCKER_PASS }}
```

> Never echo secret to logs — accidentally exposed হয়।

## Other CI tools

| Tool | কোথায় |
|---|---|
| GitHub Actions | GitHub repo |
| GitLab CI | GitLab |
| Azure DevOps | Microsoft |
| Jenkins | Self-hosted |
| CircleCI | Cloud |

Core idea same — yaml pipeline।

## Deployment strategies

| Strategy | কীভাবে |
|---|---|
| **Recreate** | পুরানো বন্ধ → নতুন চালু (downtime) |
| **Rolling** | এক এক করে replace |
| **Blue-Green** | দুইটা environment, switch traffic |
| **Canary** | নতুন version এ 10% traffic, gradually বাড়াও |

## Common mistake

- Test skip — production এ break
- Secret commit/log expose
- Direct deploy to prod (no staging)
- No rollback plan — break হলে stuck
- Long pipelines — > 15 min feedback hurt productivity

## পরবর্তী

- [DEVOPS-06-IAC-BANGLA.md](DEVOPS-06-IAC-BANGLA.md)
