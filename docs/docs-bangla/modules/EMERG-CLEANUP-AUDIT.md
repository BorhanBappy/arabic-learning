# EMERG — Cleanup Audit (unused / redundant)

**Companion to:** [EMERG.md](EMERG.md) · [EMERG-DATA-MODEL-RULES.md](EMERG-DATA-MODEL-RULES.md)
**Status:** 📋 Audit only (2026-06-15) — এখনো কিছু সরানো হয়নি; এই ডক থেকে scope ঠিক করুন।

> লক্ষ্য: bloat কমাতে EMERG থেকে কী সরানো যায় তা চিহ্নিত করা। Findings গুলো
> **risk** অনুযায়ী ভাগ করা: 🟢 dead (কোনো ref নেই, নিরাপদ) · 🟡 redundant-but-used (refactor) · 🔴 বড় refactor।
> NOTE: এটা [EMERG-DATA-MODEL-RULES.md](EMERG-DATA-MODEL-RULES.md) এর আগের "Option 1 — delete nothing"
> lock কে উল্টে দেয়; action নেওয়ার আগে confirm করুন।

---

## 🟢 A. Dead code — নিরাপদ, কোনো migration নেই

এগুলোর কোনো remaining reference নেই (বেশিরভাগই PatientArrival menu কে Edit + Consultation + Print Slip
এ trim করার ফলে orphaned)। এগুলো সরালে কোনো behaviour বদলায় না।

| Item | কোথায় | কেন dead |
|---|---|---|
| `setStatus()` + `deleteArrival()` JS | PatientArrival/Index.cshtml (~L1010-1016) | যে menu item এগুলো call করত সেগুলো সরানো হয়েছে; আর কোনো caller নেই |
| `UpdateStatus` action | PatientArrivalController.cs:396 | শুধু `setStatus()` এতে post করত |
| `DeleteArrival` action | PatientArrivalController.cs:389 | শুধু `deleteArrival()` এতে post করত |
| `ArrivalSlipModel.DestinationLocation` + `TriageRoom`/`ResusRoom` load | ArrivalSlipModel.cs | "Please Report To" block slip থেকে সরানো — এখন compute হয় কিন্তু কখনো render হয় না |

**Cost:** ~৪টা ছোট deletion, কোনো DB change নেই। **Verify:** মোছার আগে প্রতিটা নাম আরেকবার grep করুন।

---

## 🟡 B. Redundant-but-used — আসল refactor, migration লাগবে

### B1. `EmergencyPatient` table (derived cache) — সবচেয়ে বড় আইটেম
- **What:** `EmergencyArrival` + সর্বশেষ `TriageAssessment` + active `BayAssignment`
  এর একটা denormalized mirror, `EmergencyPatientModel.EnsureActiveArrivalsTrackedAsync()`
  দিয়ে rebuild হয়। কোনো original data ধরে রাখে না।
- **~২৫টা file / ২৮টা ref এ ব্যবহৃত:** EmergencyPatient controller+model+service+repo+UoW+config,
  EmergencyCensus, EmergencyDashboard, SeedEmergency/SeedModel, DoctorConsultationModel,
  EdDisposition & EdOrders & EmergencyDashboard views, EmergencyPatient/* views, Startup
  (DI), ApplicationDbContext (DbSet + table)।
- **Remove cost:** 🔴 high — প্রতিটা reader কে বদলে Arrival+Triage+Bay (বা একটা
  replacement DB view) query করতে হবে; DbSet/table + migration drop; controller/model/service/repo/UoW/views delete।
- **naively সরালে যা ভাঙে:** ED Census board, Dashboard counts, Doctor/EdOrders/EdDisposition
  screen গুলো যেগুলো cached row পড়ে।
- **Safer path:** আগে টেবিলটাকে একটা read-only query/`EmergencyArrival`-based projection দিয়ে
  replace করুন (একই shape রাখুন), তারপর সব reader projection ব্যবহার করলে টেবিল drop করুন।

### B2. Duplicate descriptive columns
- **What:** একই value টেবিল জুড়ে কপি করা — `EsiLevel` & `BayCode` **৪**টা টেবিলে,
  `PatientName`/`Mrn`/`ChiefComplaint` **৩**টায়, `Age`/`Gender` ২টায়
  (দেখুন [EMERG-DATA-MODEL-RULES.md](EMERG-DATA-MODEL-RULES.md) §2)।
- **Used:** join ছাড়া queue/board/log এ display এর জন্য।
- **Remove cost:** 🟡 medium — প্রতিটা reader কে canonical owner এ join করতে update করুন, তারপর
  column + migration drop। log টেবিলে (`BayAssignment`) snapshot copy গুলো থাকবে।
- **Recommendation:** রাখুন (locked rule অনুযায়ী এগুলো ইচ্ছাকৃত snapshot/cache);
  একটা column তখনই drop করুন যখন কিছুই আর সেটা পড়ে না।

### B3. `EdReassessment` table
- **What:** original + নতুন `TriageAssessment` link করে; ধারণাগতভাবে একটা re-triage শুধু একটা
  নতুন `TriageAssessment` row + একটা `IsReassessment` flag হতে পারত।
- **Used:** ১২টা ref (ReassessmentController/Model/Service/repo + seed)।
- **Remove cost:** 🟡 medium — `TriageAssessment` এ fold + migration; Reassessment page আবার লেখা।
- **Recommendation:** low priority; re-assessment UI নতুন করে না গড়লে রেখে দিন।

---

## ✅ সরানো যাবে না (সম্প্রতি যোগ / সক্রিয়ভাবে ব্যবহৃত)
- `EdOrder.MedicalServiceId/LabTestId/PerformedByUserId/PerformedAt`,
  `PatientInvestigation.EmergencyArrivalId`,
  `EmergencyInitialTreatment.{HistoryOfPresentIllness,ExaminationFindings,PrimaryDiagnosis}`,
  `EmergencyArrival.TokenNumber` — সব নতুন + wired (DoctorConsultation, arrival token, slip)।

---

## Recommended order
1. **🟢 A (dead code)** — দ্রুত, zero-risk; আগে করুন।
2. **🟡 B1 via projection** — `EmergencyPatient` টেবিলকে একটা query দিয়ে replace করুন, shape রাখুন, তারপর drop। সবচেয়ে বড় bloat জয়, তবে ধাপে ধাপে করুন।
3. **🟡 B2/B3** — শুধু ওই screen গুলোর UI rework এর সাথে; নইলে locked snapshot rule অনুযায়ী রেখে দিন।

> এক migration এ টেবিল/column bulk-drop করবেন **না** — প্রতি item ধরে ধাপে ধাপে করুন, মাঝে build + smoke-test করুন।
