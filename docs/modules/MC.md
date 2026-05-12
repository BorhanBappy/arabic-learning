# MC — Monitoring Center / NOC

**Module code:** `MC`
**Area folder:** [HMS.Web/Areas/MC/](../../HMS.Web/Areas/MC/)
**Sidebar group:** *Monitoring Center* · icon `fa fa-television` · order `29`
**Status:** 🟡 ~15% — stub controllers; NOC prototype with alert + camera views live

---

## 1. Overview

MC is the hospital's **24/7 NOC** (Network Operations Centre) — unified monitoring of applications (all HMS modules), servers, network, printers, databases, medical devices (HL7/DICOM feeds), security events, CCTV, backups/DR, and SLA/uptime reporting. Alerts drive incidents; runbooks guide resolution; on-call roster routes after-hours.

Primary users: **ITAdmin**. Audited by Compliance for HIPAA / DGHS / ISO 27001 adherence.

---

## 2. Menu & Submenu

```
Monitoring Center (MC)
├── Dashboard                           → /MC/McDashboard
├── Alert Management                    → /MC/AlertManagement
├── CCTV / Camera Monitor               → /MC/CameraMonitor
└── Insights
    └── Reports                         → /MC/McReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/MC/McDashboard` | NOC Dashboard | Health tiles per category — apps / servers / network / devices / DB / printers / CCTV / backups. Big-Board TV mode. |
| `/MC/AlertManagement` | Alert Management | Live alert stream with severity; acknowledge + suppress + rule builder; alert-to-runbook mapping. |
| `/MC/CameraMonitor` | Camera Monitor | All cameras with online/offline + recording status + NVR health + visitor management cross-link to [BDI](BDI.md). |
| `/MC/McReports` | Reports | MTTR / MTBF, Alert Volume, Top Noisy Systems, Capacity Forecast, Infrastructure Cost & Usage, Custom Builder. |

> The prototype covers 18 menu groups (Dashboard, Live Map, Alerts, Incidents, Applications, Servers, Network, Printers, Databases, Medical Devices, Security, CCTV, Backups/DR, SLA, Runbooks, On-Call, Reports, Settings). In the current build they are tabs / sub-views of the 4 controllers above.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `mc` | Module root |
| `mc.camera` | Camera Monitor |
| `mc.alert` | Alert Management |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| ITAdmin | ✅ | ✅ | ✅ | ⛔ | **Primary** — NOC operations |

Slug pattern: `mc`, `bdi`, `ams`.

---

## 5. Key Features

- **Unified health dashboard** across 10 categories; TV Big-Board mode for wall display.
- **Alert pipeline** — severity classification, deduplication, escalation, suppression, tuning.
- **Incident command** for P1/P2/P3 with war-room, comms log, post-mortem library.
- **Application + HMS module-specific KPIs** and synthetic monitors (scripted login, book, view chart).
- **Medical Device monitoring** — LIS analysers, RIS modalities, ICU monitors, ventilators, IV pumps, HL7/FHIR queue.
- **Security events** — failed logins, port scans, IDS/IPS, vulnerability scans.
- **CCTV + Access Control** integrated — NVR health + BDI cross-link.
- **RPO/RTO Compliance** with DR site status and drill log.
- **Runbooks** mapped to alerts + on-call roster with escalation matrix.

---

## 6. User Journeys (Full Workflow)

### Journey A — P1 Incident (HMS Web down)

**Actors:** Tier-1 → Tier-2 → Incident Manager · **Trigger:** Synthetic monitor fails · **Outcome:** Service restored; post-mortem.

1. Synthetic monitor on `/MC/McDashboard` fails → alert fires on `/MC/AlertManagement` Critical.
2. Tier-1 pages on-call; acknowledges; starts incident on `/MC/AlertManagement` Incident view.
3. Runbook auto-linked; Tier-1 executes steps; escalates to Tier-2 if unresolved.
4. Major Incident War Room opens; comms fire to stakeholders; status updates every 15 min.
5. Service restored; post-mortem written in library; action items assigned.

### Journey B — Medical Device Dropout

**Actors:** Biomed + ITAdmin · **Trigger:** LIS analyser HL7 feed stops · **Outcome:** Feed restored; missed results reconciled.

1. `/MC/McDashboard` Medical Devices section flags lost heartbeat.
2. BMET dispatches to analyser; physical check; network + HL7 config verified.
3. Feed restores; queued results drain; reconciled with [LIS](LIS.md).

### Journey C — Security Event (failed logins)

**Actors:** Security Analyst · **Trigger:** Repeated failed logins from single IP · **Outcome:** IP blocked; user notified.

1. `/MC/AlertManagement` flags failed-login spike.
2. Analyst correlates source IP vs target account; brute force confirmed.
3. IP blocked at firewall; account locked; owner contacted; forensic capture preserved.

### Journey D — Scheduled Maintenance Window

**Actors:** ITAdmin · **Trigger:** Saturday night patching · **Outcome:** Alerts suppressed; patching done.

1. `/MC/AlertManagement` Settings → schedules Maintenance Window 02:00-06:00.
2. Alerts suppressed for scoped services during window.
3. Patching executed per runbook; post-patch smoke test clears; window closes; alerts re-armed.

### Journey E — Backup Verification (restore drill)

**Actors:** DBA · **Trigger:** Monthly restore drill · **Outcome:** Backup viability proven.

1. `/MC/McDashboard` Backups → pick last week's backup → restore to sandbox DB.
2. Integrity check passes; restore time measured against RTO.
3. Event logged on `/MC/McReports`; drill compliance recorded.

### Journey F — Printer Toner Auto-Reorder

**Actors:** Admin Desk · **Trigger:** Toner below threshold · **Outcome:** Replacement delivered.

1. `/MC/McDashboard` Printers shows toner <15%.
2. Auto-reorder fires PR to [SCM](SCM.md); spare ships to location.
3. Printer serviced; toner replaced; event closed.

### Journey G — CCTV Visitor Sign-out Check

**Actors:** Security Supervisor · **Trigger:** After-hours audit · **Outcome:** Unaccounted visitors investigated.

1. `/MC/CameraMonitor` Visitor Management — today's visitors vs [BDI](BDI.md) active passes.
2. Unmatched → tour the premises; visitor located or escalated.
3. Pass force-closed; audit entry preserved.

---

## 7. Related Modules

- [BDI](BDI.md) — access events + visitor management.
- [AMS](AMS.md) — IT asset inventory.
- [LIS](LIS.md) / [RIS](RIS.md) — medical device HL7/DICOM feeds monitored.
- [RBAC](RBAC.md) — security events feed.
- All modules — synthetic monitors + module-KPI health.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/MC_Menu_Structure.md](../../HMS.Web/docs/all/MC_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/MC_Task_List.md](../../HMS.Web/docs/all/MC_Task_List.md)
- Prototype: [HMS.Web/docs/all/MC_Prototype.html](../../HMS.Web/docs/all/MC_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#mc--monitoring-center--noc)
