# Incident Response & SRE (Bangla)

> Production down. কী করবা প্রথম ৫ মিনিটে?

## Severity levels

| Level | Example | Response |
|---|---|---|
| SEV-1 | Entire site down, data loss | All hands, immediate |
| SEV-2 | Major feature broken | Within 30 min |
| SEV-3 | Minor feature, workaround আছে | Business hours |
| SEV-4 | Cosmetic, no user impact | Backlog |

## First 5 minutes

1. **Acknowledge** — "I'm on it" channel এ post
2. **Assess impact** — কতজন affected? data loss?
3. **Mitigate, then investigate** — rollback আগে, root cause পরে
4. **Communicate** — status page update, users কে জানাও
5. **Coordinate** — incident commander assign

## Rollback strategies

| Deploy type | Rollback |
|---|---|
| K8s rolling | `kubectl rollout undo` |
| Blue/Green | Switch traffic back |
| Feature flag | Flag off (no deploy) |
| DB migration | Reverse migration script (pre-tested) |

> **Rule**: প্রতিটা migration এর pre-tested rollback script থাকবে।

## Communication template

```
[INCIDENT] HMS production slow
Started: 14:32 UTC
Impact: Patient list page > 5s response
Affected: All users
Status: Investigating
Update: 14:45
```

প্রতি ১৫ মিনিটে update। Silence panic বাড়ায়।

## Tools during incident

- Status page (statuspage.io / cachet)
- Runbook — pre-written steps for common issues
- Dashboard — Grafana board bookmark
- Logs — centralized search ready
- Chat channel dedicated (#incident-2024-01-15)

## Postmortem (blameless)

Incident শেষ → ২৪-৪৮ ঘণ্টায় document:

1. **What happened** — timeline
2. **Impact** — users, revenue, data
3. **Root cause** — 5 whys
4. **What went well** — detection, response
5. **What didn't** — gaps
6. **Action items** — owner + deadline

> **Blameless**: "John pushed bad code" না। "Code review process didn't catch X" যাও।

## 5 Whys example

> User couldn't login
> Why? — Token validation failing
> Why? — JWT secret mismatch
> Why? — Prod env var not updated after rotation
> Why? — No checklist for secret rotation
> Why? — Process undocumented
>
> **Action**: Write secret rotation runbook + checklist

## Error budget

99.9% SLO → মাসে 43 min downtime allowed। Budget exhausted → feature freeze, focus on reliability।

## On-call

- Rotation (weekly, fair distribution)
- Primary + secondary
- Compensation (off-hour pay or comp time)
- Escalation path clear
- Handoff doc at shift change

## Runbook example

```markdown
# DB connection pool exhausted

## Symptoms
- 500 errors on patient endpoints
- DB metric: active connections = max

## Immediate action
1. Restart hms-web pods: `kubectl rollout restart deployment/hms-web`
2. Check for slow queries: SQL `sp_who2`
3. If recurring, scale DB tier

## Root cause investigation
- Check log for "connection timeout"
- Recent deploy? Rollback
```

## Common mistake

- Jump to fix without understanding — make worse
- Don't tell users — trust loss
- Skip postmortem — same incident আবার
- Blame people — culture damages
- No runbook — knowledge in one person's head
- Alert ignored too long — silent failure

## শেষ

এই series এ 12 DevOps doc complete। Total: 1 (permissions) + 12 (ASP.NET) + 12 (DevOps) = **25 docs**।

দেখো [README-LEARNING-BANGLA.md](README-LEARNING-BANGLA.md) — সব doc এর index।
