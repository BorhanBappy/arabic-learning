# DevOps Security (Bangla)

> Engineer যা configure করে, attacker সেটা টার্গেট করে।

## Principles

1. **Least privilege** — যা লাগে শুধু তা access
2. **Defense in depth** — multiple layers
3. **Zero trust** — কাউকে by default trust করো না
4. **Encrypt everything** — at rest + in transit
5. **Audit** — কে কী করল log

## Secrets management

✗ DON'T:
- Git commit এ password
- ENV var visible to all
- Plain text appsettings.json

✓ DO:
- Azure Key Vault / AWS Secrets Manager / HashiCorp Vault
- Sealed Secrets (K8s)
- User secrets (dev only)
- Rotation policy

## SSH hardening

```
PermitRootLogin no
PasswordAuthentication no
AllowUsers bappy
Port 2222            # non-default (security through obscurity, light)
```

Key-only auth + fail2ban।

## Container security

- Run as non-root user (`USER 1000`)
- Don't run with `--privileged`
- Scan image (`docker scout`, `trivy`)
- Minimal base image (`alpine`, `distroless`)
- Read-only root FS where possible

## Network security

- Private subnet for DB
- WAF (web application firewall) frontend এ
- DDoS protection (Cloudflare, Azure Front Door)
- Rate limiting

## TLS

- TLS 1.2+ only
- Strong ciphers
- HSTS header
- Cert auto-renewal

## OWASP Top 10 (DevOps relevant)

| Threat | DevOps fix |
|---|---|
| Injection | parameterized query (app), WAF |
| Broken auth | strong password policy, MFA |
| Sensitive data exposure | encryption, key rotation |
| Misconfiguration | hardening checklist, CIS benchmark |
| Outdated components | dependency scan (dependabot, snyk) |
| Logging gap | centralized log + alert |

## Patching

- Auto-update OS security patch (`unattended-upgrades`)
- Container image rebuild weekly
- Dependency vulnerability scan in CI

## Backups

- 3-2-1 rule: 3 copies, 2 media, 1 offsite
- **Test restore** — backup না কাজ করে অর্ধেক ক্ষেত্রে কেউ test করেনি
- Encrypt backup
- Retention policy (HMS এর জন্য legal compliance চেক করো)

## Audit logging

কে / কী / কখন / কোথা থেকে — সব log:
- SSH login
- IAM changes
- Production deploy
- DB schema migration

HMS এ `RbacOperationLog` table এ user action log হয়।

## Common mistake

- "Allow all" firewall rule
- Default password প্রোডাকশনে
- Key kept beside lock (.env in repo, key in same VM as DB)
- No 2FA on admin accounts
- "We'll add security later"
- Public S3/Blob — data leak news এর #1 কারণ

## পরবর্তী

- [DEVOPS-11-BASH-BANGLA.md](DEVOPS-11-BASH-BANGLA.md)
