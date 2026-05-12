# TD — Training & Development

**Module code:** `TD`
**Area folder:** [HMS.Web/Areas/TD/](../../HMS.Web/Areas/TD/)
**Sidebar group:** *Training & Development* · icon `fa fa-graduation-cap` · order `30`
**Status:** 🟡 ~15% — stub controllers; catalog + classroom prototype live

---

## 1. Overview

TD is the hospital **LMS (Learning Management System)** — course catalog, course builder, classroom sessions, assessments, skills and competency library, certifications (CME/CPD, licence renewal), onboarding programs, mandatory compliance training (Infection Control, BLS/ACLS, Hand Hygiene, Fire Safety, Privacy), learning paths, and trainer management. Certificates issued here feed [HRM](HRM.md) compliance gates.

Primary users: **HRManager**. Learners are all employees; trainers can be internal or external.

---

## 2. Menu & Submenu

```
Training & Development (TD)
├── Dashboard                           → /TD/TdDashboard
├── Course Catalog                      → /TD/CourseManagement
├── Training Calendar                   → /TD/TrainingCalendar
└── Insights
    └── Reports                         → /TD/TdReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/TD/TdDashboard` | Dashboard | Active learners, courses live, completion rate, compliance %, certificates expiring (30d), training hours MTD. Compliance heat-map. |
| `/TD/CourseManagement` | Course Management | Catalog + course builder + question bank + media library + SCORM/xAPI import + templates + assessments. |
| `/TD/TrainingCalendar` | Training Calendar | Classroom + virtual session scheduler with trainer + room + roster; QR / biometric attendance. |
| `/TD/TdReports` | Reports | Completion, Compliance, Skill Gap, ROI, Engagement, Expiring Certifications, Custom Builder. |

> The prototype covers 14 menu groups (Dashboard, My Learning, Course Catalog, Course Builder, Classroom, Assessments, Skills, Certifications, Onboarding, Compliance, Learning Paths, Trainers, Reports, Settings). In the current build they are tabs / sub-views of the 4 controllers above.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `td` | Module root |
| `td.training` | Training Calendar + sessions |
| `td.course` | Course Management |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| HRManager | ✅ | ✅ | ✅ | ⛔ | **Primary** — L&D admin |
| Trainer (custom) | ✅ | ✅ | 🟡 | ⛔ | Author + deliver |
| Learner (all staff) | ✅ | ⛔ | ⛔ | ⛔ | Own courses + certificates |

Slug pattern: `td`, `hrm`.

---

## 5. Key Features

- **Course Builder** — wizard + drag-drop modules (video / doc / SCORM / xAPI / quiz / live session / assignment).
- **Question Bank** + **Media Library** with version control.
- **Assessments** — quiz player + grading queue + item analysis + AI proctored exams + OSCE practical.
- **Skill Library + Role Competency Profiles** + Dept Skill Matrix + Gap Analysis.
- **IDP (Individual Development Plan)** with manager approval + 360° feedback.
- **Certifications** — CME/CPD tracker (BMDC/BNC/BCPS) + licence renewal dashboard + public QR-verification.
- **Onboarding** — role-based programs with day-by-day plans + buddy assignment.
- **Compliance Training** — Infection Control / BLS / ACLS / Hand Hygiene / Fire Safety / Privacy with overdue escalation + regulator sync.
- **Learning Paths** — curated multi-course tracks with branching prerequisites.
- **Virtual Classroom** — Zoom / MS Teams integrated with attendance auto-tracking.

---

## 6. User Journeys (Full Workflow)

### Journey A — Mandatory Compliance (Hand Hygiene annual)

**Actors:** All Staff · **Trigger:** Annual compliance cycle · **Outcome:** 100% staff certified.

1. HR publishes compliance module on `/TD/CourseManagement`; enrolment auto-assigned to all clinical staff.
2. Staff completes video + assessment on My Learning; passes; certificate issued.
3. Overdue list on `/TD/TdDashboard` auto-escalates to managers; auto-reminder SMS/email.
4. `/TD/TdReports` compliance report exports for DGHS audit.

### Journey B — New Hire Onboarding Path

**Actors:** HR + New Hire + Buddy · **Trigger:** Joining date · **Outcome:** Onboarding complete by Day 90.

1. [HRM](HRM.md) onboarding fires learning path enrolment on `/TD/CourseManagement`.
2. Day 1-5 orientation modules; Day 10 role-specific; Day 30 BLS; Day 90 competency assessment.
3. Buddy provides coaching; progress tracked on My Learning.
4. Day 90 competency sign-off unlocks full-access from probation to confirmed.

### Journey C — BMDC CPD Credits Tracking

**Actors:** Doctor · **Trigger:** Doctor attends CME event · **Outcome:** Credits banked toward renewal.

1. Doctor attends event via [EVENT](EVENT.md) → attendance captured; CME certificate auto-issued.
2. Credits logged on `/TD/CourseManagement` certification ledger; BMDC tracker cumulative.
3. Renewal dashboard shows credit balance vs required; reminders 90/60/30 days before licence expiry.

### Journey D — Schedule a Skill Lab Session

**Actors:** Trainer · **Trigger:** Hands-on BLS practice · **Outcome:** Session run; attendance captured.

1. Trainer on `/TD/TrainingCalendar` picks course + room + date + learners.
2. Auto-conflict check; session confirmed; calendar invites sent.
3. On session day, attendance via QR scan or biometric ([BDI](BDI.md)); post-session OSCE rubric scored.
4. Certificates issued on pass.

### Journey E — Skill Gap Analysis

**Actors:** HR + Department Head · **Trigger:** Quarterly review · **Outcome:** Targeted learning plan.

1. `/TD/TdReports` Skill Gap report per dept vs role competency profiles.
2. Gaps identified → course recommendations auto-generated.
3. Department Head assigns courses + deadlines; learners enrolled automatically.

### Journey F — Custom Learning Path Enrolment

**Actors:** Learner + Line Manager · **Trigger:** Career development · **Outcome:** Path enrolled with manager approval.

1. Learner browses Learning Paths catalog; requests enrolment.
2. Manager reviews; approves; path activates with sequential courses.
3. Progress tracked; quarterly check-ins.

### Journey G — Assessment Grading + Certification

**Actors:** Trainer → Compliance Officer · **Trigger:** Assessment submissions pending · **Outcome:** Graded; certified.

1. Trainer on Assessments Grading Queue reviews short-answer / practical.
2. Rubric scoring; feedback given; pass/fail determined.
3. Certificates issued (branded template with QR verification link).
4. Certificate in learner wallet + [HRM](HRM.md) employee profile.

---

## 7. Related Modules

- [HRM](HRM.md) — staff identity + compliance gates + licence compliance.
- [BDI](BDI.md) — attendance capture at classroom sessions.
- [EVENT](EVENT.md) — CME event crossover.
- [FIN](FIN.md) — external trainer honorarium.
- [OTM](OTM.md) / [PCARE](PCARE.md) / [LIS](LIS.md) — role-specific clinical training feeds.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/TD_Menu_Structure.md](../../HMS.Web/docs/all/TD_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/TD_Task_List.md](../../HMS.Web/docs/all/TD_Task_List.md)
- Prototype: [HMS.Web/docs/all/TD_Prototype.html](../../HMS.Web/docs/all/TD_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#td--training--development)
