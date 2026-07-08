# TD — Training & Development

**Module code:** `TD`
**Area folder:** [HMS.Web/Areas/TD/](../../HMS.Web/Areas/TD/)
**Sidebar group:** *Training & Development* · icon `fa fa-graduation-cap` · order `30`
**Status:** 🟡 ~15% — stub controllers; catalog + classroom প্রোটোটাইপ চালু

---

## 1. Overview

TD হলো হাসপাতালের **LMS (Learning Management System)** — course catalog, course builder, classroom session, assessments, skills ও competency library, certifications (CME/CPD, licence renewal), onboarding program, mandatory compliance training (Infection Control, BLS/ACLS, Hand Hygiene, Fire Safety, Privacy), learning path, এবং trainer management। এখানে ইস্যু করা certificate [HRM](HRM.md) compliance gate-এ ফিড করে।

প্রাইমারি ইউজার: **HRManager**। Learner সব কর্মচারী; trainer অভ্যন্তরীণ বা বাহ্যিক হতে পারেন।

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

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/TD/TdDashboard` | Dashboard | Active learners, courses live, completion rate, compliance %, certificates expiring (30d), training hours MTD। Compliance heat-map। |
| `/TD/CourseManagement` | Course Management | Catalog + course builder + question bank + media library + SCORM/xAPI import + templates + assessments। |
| `/TD/TrainingCalendar` | Training Calendar | trainer + room + roster সহ classroom + virtual session scheduler; QR / biometric attendance। |
| `/TD/TdReports` | Reports | Completion, Compliance, Skill Gap, ROI, Engagement, Expiring Certifications, Custom Builder। |

> প্রোটোটাইপটি ১৪টি মেনু গ্রুপ কভার করে (Dashboard, My Learning, Course Catalog, Course Builder, Classroom, Assessments, Skills, Certifications, Onboarding, Compliance, Learning Paths, Trainers, Reports, Settings)। বর্তমান বিল্ডে এগুলো উপরের ৪টি কন্ট্রোলারের ট্যাব / সাব-ভিউ।

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `td` | Module root |
| `td.training` | Training Calendar + sessions |
| `td.course` | Course Management |

কোনো ডেডিকেটেড C# পারমিশন কনস্ট্যান্ট নেই।

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| HRManager | ✅ | ✅ | ✅ | ⛔ | **Primary** — L&D admin |
| Trainer (custom) | ✅ | ✅ | 🟡 | ⛔ | Author + deliver |
| Learner (all staff) | ✅ | ⛔ | ⛔ | ⛔ | নিজের courses + certificates |

Slug প্যাটার্ন: `td`, `hrm`।

---

## 5. Key Features

- **Course Builder** — wizard + drag-drop module (video / doc / SCORM / xAPI / quiz / live session / assignment)।
- **Question Bank** + **Media Library**, version control সহ।
- **Assessments** — quiz player + grading queue + item analysis + AI proctored exam + OSCE practical।
- **Skill Library + Role Competency Profiles** + Dept Skill Matrix + Gap Analysis।
- **IDP (Individual Development Plan)** — manager approval + 360° feedback সহ।
- **Certifications** — CME/CPD tracker (BMDC/BNC/BCPS) + licence renewal dashboard + public QR-verification।
- **Onboarding** — day-by-day plan + buddy assignment সহ role-based program।
- **Compliance Training** — Infection Control / BLS / ACLS / Hand Hygiene / Fire Safety / Privacy, overdue escalation + regulator sync সহ।
- **Learning Paths** — branching prerequisite সহ curated multi-course track।
- **Virtual Classroom** — Zoom / MS Teams ইন্টিগ্রেটেড, অটো attendance-tracking সহ।

---

## 6. User Journeys (Full Workflow)

### Journey A — Mandatory Compliance (Hand Hygiene বার্ষিক)

**Actors:** All Staff · **Trigger:** বার্ষিক compliance cycle · **Outcome:** ১০০% staff certified।

1. HR `/TD/CourseManagement`-এ compliance module publish করে; enrolment সব clinical staff-এ অটো-অ্যাসাইনড।
2. Staff My Learning-এ video + assessment সম্পন্ন করেন; pass করেন; certificate ইস্যু।
3. `/TD/TdDashboard`-এ Overdue লিস্ট অটো manager-দের কাছে escalate হয়; অটো-reminder SMS/email।
4. DGHS audit-এর জন্য `/TD/TdReports` compliance রিপোর্ট export।

### Journey B — New Hire Onboarding Path

**Actors:** HR + New Hire + Buddy · **Trigger:** Joining date · **Outcome:** Day 90-এর মধ্যে Onboarding সম্পন্ন।

1. [HRM](HRM.md) onboarding `/TD/CourseManagement`-এ learning path enrolment ফায়ার করে।
2. Day 1-5 orientation module; Day 10 role-specific; Day 30 BLS; Day 90 competency assessment।
3. Buddy কোচিং দেন; My Learning-এ progress ট্র্যাক হয়।
4. Day 90 competency sign-off probation থেকে confirmed-এ full-access আনলক করে।

### Journey C — BMDC CPD Credits Tracking

**Actors:** Doctor · **Trigger:** ডাক্তার CME event-এ অংশ নেন · **Outcome:** Renewal-এর দিকে Credit banked।

1. Doctor [EVENT](EVENT.md)-এর মাধ্যমে event-এ অংশ নেন → attendance ক্যাপচার্ড; CME certificate অটো-ইস্যু।
2. `/TD/CourseManagement` certification ledger-এ Credit logged; BMDC tracker cumulative।
3. Renewal dashboard required-এর বিপরীতে credit balance দেখায়; licence expiry-এর ৯০/৬০/৩০ দিন আগে reminder।

### Journey D — একটি Skill Lab Session Schedule

**Actors:** Trainer · **Trigger:** Hands-on BLS practice · **Outcome:** Session চলে; attendance ক্যাপচার্ড।

1. Trainer `/TD/TrainingCalendar`-এ course + room + date + learners বেছে নেন।
2. অটো-conflict check; session কনফার্মড; calendar invite পাঠানো।
3. Session day-তে QR scan বা biometric ([BDI](BDI.md)) দিয়ে attendance; session-পরবর্তী OSCE rubric scored।
4. Pass করলে certificate ইস্যু।

### Journey E — Skill Gap Analysis

**Actors:** HR + Department Head · **Trigger:** Quarterly review · **Outcome:** Targeted learning plan।

1. `/TD/TdReports` Skill Gap রিপোর্ট প্রতি dept বনাম role competency profile।
2. Gap শনাক্ত → course recommendation অটো-জেনারেটেড।
3. Department Head course + deadline অ্যাসাইন করেন; learner অটোমেটিকভাবে enrolled।

### Journey F — Custom Learning Path Enrolment

**Actors:** Learner + Line Manager · **Trigger:** Career development · **Outcome:** Manager approval সহ Path enrolled।

1. Learner Learning Paths catalog ব্রাউজ করেন; enrolment অনুরোধ করেন।
2. Manager রিভিউ করেন; approve করেন; sequential course সহ path সক্রিয় হয়।
3. Progress ট্র্যাক হয়; quarterly check-in।

### Journey G — Assessment Grading + Certification

**Actors:** Trainer → Compliance Officer · **Trigger:** Assessment submission pending · **Outcome:** Graded; certified।

1. Trainer Assessments Grading Queue-এ short-answer / practical রিভিউ করেন।
2. Rubric scoring; feedback দেওয়া; pass/fail নির্ধারিত।
3. Certificate ইস্যু (QR verification link সহ branded template)।
4. Certificate learner wallet + [HRM](HRM.md) employee profile-এ।

---

## 7. Related Modules

- [HRM](HRM.md) — staff identity + compliance gate + licence compliance।
- [BDI](BDI.md) — classroom session-এ attendance capture।
- [EVENT](EVENT.md) — CME event crossover।
- [FIN](FIN.md) — external trainer honorarium।
- [OTM](OTM.md) / [PCARE](PCARE.md) / [LIS](LIS.md) — role-specific clinical training feed।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/TD_Menu_Structure.md](../../HMS.Web/docs/all/TD_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/TD_Task_List.md](../../HMS.Web/docs/all/TD_Task_List.md)
- Prototype: [HMS.Web/docs/all/TD_Prototype.html](../../HMS.Web/docs/all/TD_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#td--training--development)
