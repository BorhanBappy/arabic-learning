# QUEUE — Queue Management

**Module code:** `QUEUE`
**Area folder:** [HMS.Web/Areas/QUEUE/](../../HMS.Web/Areas/QUEUE/)
**Sidebar group:** *Queue Management* · icon `fa fa-ticket` · order `32`
**Status:** 🟡 ~5% — stub controllers

---

## 1. Overview

QUEUE runs **token queues** across counters — OPD registration, billing, pharmacy, lab sample collection, radiology reception. Patients pull a token (paper or virtual QR), the display board shows Now Serving and Ahead, and the Queue Operator calls tokens on screens visible to the waiting area. Integrates with [ACARE](ACARE.md) for patient identity and [MC](MC.md) for display board health.

Primary users: **QueueOperator**. Public-facing display screens are viewed by patients.

---

## 2. Menu & Submenu

```
Queue Management (QUEUE)
├── Queue Service                       → /QUEUE/QueueService
├── Queue Counter                       → /QUEUE/QueueCounter
├── Ticket                              → /QUEUE/Ticket
└── Token Call                          → /QUEUE/TokenCall
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/QUEUE/QueueService` | Queue Service master | Defines queue service types — OPD Registration / Billing / Pharmacy / Lab Sample / Radiology Reception — with prefix, priority rules, SLA. |
| `/QUEUE/QueueCounter` | Queue Counter | Physical counter master — counter name, service mapping, operator assignment, opening hours. |
| `/QUEUE/Ticket` | Ticket | Token issuance + live queue status per service; searchable by token # or patient MRN. |
| `/QUEUE/TokenCall` | Token Call | Operator console — **Next** button to advance queue; Recall / Skip / Transfer to another counter; auto-announcement + display update. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `queue` | Module root |
| `queue.token` | Ticket issuance |
| `queue.display` | Display board |
| `queue.config` | Service + counter config |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| QueueOperator | ✅ | ✅ | ✅ | ⛔ | **Primary** — run queue |
| Receptionist | ✅ | ✅ | 🟡 | ⛔ | Issue tokens at front desk |

Slug pattern: `queue`.

---

## 5. Key Features

- **Multi-service queue** — each service has its own queue with prefix (e.g., R01, B01, P01).
- **Token issuance** — paper ticket or virtual QR on phone; patient-side poster shows how to join.
- **Now Serving + Ahead** display board on public screens.
- **Operator Console** — Next / Recall / Skip / Transfer buttons.
- **Priority rules** — elderly / PWD / pregnant / critical jump the queue.
- **Wait-time estimate** shown to patient at issue and on display.
- **Virtual queue** — patient can wait elsewhere; get SMS when 2 tokens ahead.
- **Auto-announcement** via PA system ("Token R25, please proceed to Counter 3").
- **Skip/Recall** if patient not present when called.

---

## 6. User Journeys (Full Workflow)

### Journey A — OPD Walk-In Registration

**Actors:** Patient → Receptionist · **Trigger:** Patient walks in for OPD · **Outcome:** Registered + next queue (billing).

1. Patient taps Self-Kiosk or receptionist on `/QUEUE/Ticket` → picks Service = OPD Registration → Token R45 issued.
2. Patient waits; display board at reception shows Now Serving: R41, Ahead: 4.
3. Operator on `/QUEUE/TokenCall` clicks **Next** → display flips R41 → R42; patient R42 proceeds to counter.
4. Registration completed; patient issued next token for Billing service.

### Journey B — Virtual Queue (mobile)

**Actors:** Patient · **Trigger:** Patient joins via QR on arrival · **Outcome:** SMS-notified when called; waits outside.

1. Patient scans QR at hospital entrance → virtual ticket issued to phone with service + est. wait.
2. Patient goes to café or waits outside; phone shows live queue position.
3. When 2 tokens ahead, SMS: "Please return — your token is 2 away."
4. Patient arrives; operator calls; standard service.

### Journey C — Priority Skip (senior citizen)

**Actors:** Receptionist · **Trigger:** Elderly patient visibly struggling · **Outcome:** Priority queue skip per policy.

1. Receptionist on `/QUEUE/Ticket` issues with **Priority** flag.
2. Operator queue shows priority tokens on top.
3. On next **Next** click, priority token called ahead of regular queue.

### Journey D — Recall / Skip (absent patient)

**Actors:** Operator · **Trigger:** Token called but patient absent · **Outcome:** Skipped; recall later.

1. Operator calls R30; patient doesn't present within 60s.
2. **Skip** button advances queue; R30 moved to recall list.
3. Second **Recall** call at end of current batch; if still absent, token voided with reason.

### Journey E — Transfer to Another Counter

**Actors:** Operator · **Trigger:** Counter closing / specialised service · **Outcome:** Token moved to another counter.

1. Operator selects token; **Transfer** to target counter on `/QUEUE/TokenCall`.
2. Patient notified via PA; target counter queue updated.

### Journey F — Service + Counter Setup (admin)

**Actors:** Admin · **Trigger:** New counter opening · **Outcome:** Counter live.

1. Admin on `/QUEUE/QueueService/Add` defines service (Pharmacy, prefix "P", priority rules).
2. `/QUEUE/QueueCounter/Add` creates physical counter, maps to service, assigns operator shift.
3. Display board configured; opening hours set.
4. Goes live for next shift.

### Journey G — Display Board Health

**Actors:** ITAdmin · **Trigger:** Display freezing · **Outcome:** Restored via [MC](MC.md).

1. [MC](MC.md) `/MC/McDashboard` alert — display-board offline.
2. ITAdmin dispatches; hardware/network issue resolved.
3. Board reconnects; last state restored; audit logged.

---

## 7. Related Modules

- [ACARE](ACARE.md) — patient identity + registration integration.
- [PHAR](PHAR.md) — pharmacy counter queue.
- [LIS](LIS.md) — lab phlebotomy counter queue.
- [RIS](RIS.md) — imaging reception queue.
- [MC](MC.md) — display board health monitoring.
- [HRM](HRM.md) — operator identity.

---

## 8. Reference Docs

- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md)
- Seed summary: [docs/SeedData_Summary.md](../SeedData_Summary.md)
