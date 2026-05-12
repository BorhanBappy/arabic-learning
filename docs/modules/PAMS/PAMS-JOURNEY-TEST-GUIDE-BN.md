# PAMS — রোগী ভর্তি ব্যবস্থাপনা: জার্নি A–G শেষ-থেকে-শেষ গাইড (বাংলা)

**মডিউল:** PAMS (Patient Admission Management)
**ব্রাঞ্চ:** `feat/705-emergency-and-admission-l2`
**লগইন:** `admin` / `HMSapp@12345`
**চালানো:** `dotnet run --project HMS.Web`
**সর্বশেষ হালনাগাদ:** 2026-05-12

এই গাইড [PAMS.md](../PAMS.md#6-user-journeys-full-workflow) এর অংশ ৬-এ উল্লিখিত সাতটি ভর্তি-জার্নি (A থেকে G) ধাপে ধাপে বাংলায় বুঝিয়ে দেয়। প্রতি ধাপে — **কী করতে হবে**, **স্ক্রিনে কী আসবে**, এবং **ডেটাবেজের কোন রো লেখা হবে** তা বলা আছে।

---

## পার্ট ০ — একবারের সেটআপ

### ০.১ মাইগ্রেশন + একসাথে সব ডেটা সিড করা

```powershell
dotnet ef database update --project HMS.Repository --startup-project HMS.Web --context ApplicationDbContext
dotnet run --project HMS.Web
```

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|--------|-------------------|----------------|
| ০.১ | `admin` / `HMSapp@12345` দিয়ে লগইন | ড্যাশবোর্ড লোড | — |
| ০.২ | EMERG ডেটা প্রথমে সিড করুন: `/EMERG/SeedEmergency` → **Seed Everything** | সবুজ লগ আসবে | `SELECT COUNT(*) FROM emerg_arrivals` ≥ 8 |
| ০.৩ | এরপর PAMS ডেটা সিড করুন: `/PAMS/SeedPams` → বড় লাল **Seed Everything (PAMS)** বাটনে ক্লিক | "PAMS Seed-Everything finished — N ok, 0 failed" বার্তা আসবে | `SELECT COUNT(*) FROM pcare_patient_admissions` ≥ 5 |

> ০.৩-এর পর ডেটাবেজে থাকবে: ভর্তির ধরন, বেডের তালিকা, রেফারেল হাসপাতাল, ঝুঁকি ফ্যাক্টর, একাধিক ভর্তি অনুরোধ, ৫টি+ সক্রিয় ভর্তি, ফাইন্যান্সিয়াল ক্লিয়ারেন্স, চেকলিস্ট, প্রি-অ্যাডমিশন ওয়ার্কআপ, পেশেন্ট ওরিয়েন্টেশন, ভাইটাল রেকর্ড, ওয়েটিং লিস্ট ও বাতিল রো।

### ০.২ নতুন কলামগুলো DB-তে আছে কি না যাচাই

```sql
SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='pams_admission_requests';
-- Expect: PipelineStatus, Source, AdmissionRequestOn

SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='pcare_patient_admissions';
-- Expect: AdmissionNo
```

### ০.৩ স্টেজ নেভিগেশন ও অ্যাডমিশন পিকার (নতুন)

PAMS-এর পাঁচটি স্টেজ পেজ (Pre-Admission Workup → Financial Clearance → Register Patient → Admission Checklist → Patient Orientation) এখন একটি কমন স্টেজ-নেভ স্ট্রিপ দেখায়। স্টেজগুলোর অর্ডার `EnumPamsStage`-এ লক করা: `Workup=0, Financial=1, Registration=2, AdmissionGate=3, Orientation=4` — এই এনাম ভ্যালুগুলো `PamsChecklistItemKeys.Stage*` স্ট্রিং কনস্ট্যান্টের সাথে এক-এক করে মিলে।

| কী | ফলাফল |
|----|--------|
| `?admissionId=` ছাড়া যেকোনো স্টেজ পেজ খুললে | পেজের উপরে **Pick an admission** কার্ড আসবে — সক্রিয় ভর্তিগুলোর তালিকা থেকে যেকোনোটিতে ক্লিক করলে সেই স্টেজে চলে যাবে |
| `?admissionId=<stale-guid>` পাস করলে | "Admission not found" সতর্কবার্তা + একই পিকার দেখাবে — FK ক্র্যাশ আর হবে না |
| স্টেজ-নেভ স্ট্রিপে অন্য স্টেজে ক্লিক | বর্তমান `admissionId` সংরক্ষণ করে পরের স্টেজে নিয়ে যাবে |

> পুরোনো ব্যবহারঃ সরাসরি URL টাইপ করলে যদি admissionId না থাকে, আগে empty পেজ আসত — এখন এক ক্লিকে যেকোনো সক্রিয় ভর্তি খুলে কাজ শুরু করা যাবে।

### ০.৪ Task Panel + Manual Handoff (নতুন)

প্রতিটি স্টেজ পেজে এখন একটা **Task Panel** আছে। প্রতি পেজের জন্য canonical task list `PamsChecklistItemKeys.ItemsForStage(<stage>)` থেকে আসে — পেজ প্রথমবার খুললে auto-seed হয়ে `pams_admission_checklist_items`-এ লেখা হয়।

| পদক্ষেপ | আচরণ |
|---------|------|
| ব্যবহারকারী একটা task-এর পাশে **Done** বাটনে ক্লিক করে | সেই row-এর `IsCleared=true, ClearedAt=now, ClearedByUserId=current`; পেজ reload হয়, task panel-এর "Done" সেকশনে strike-through হয়ে নিচে চলে যায় |
| সব task done হলে | Task panel-এর নিচে সবুজ footer-এ **"Next: <NextStage> →"** বাটন আসে; কেউ ক্লিক না করলে পেজে থাকবে |
| **Auto-redirect একদম নেই** | আগে Financial.Capture / RegisterPatient.Submit / Checklist.MarkCleared / Orientation.Save সবাই অন্য controller-এ redirect করত — এখন প্রত্যেকটা নিজের পেজেই থাকে। পরের ব্যক্তি (cashier → receptionist → ward nurse, ইত্যাদি) কাজ শেষে Next ক্লিক করেই হ্যান্ডঅফ করেন |
| Orientation শেষ হলে | Next CTA → **Active Admission** পেজ-এ যাবে (terminal stage) |

> এই প্যাটার্ন কেন: প্রতি পেজের কাজ আলাদা ডেস্কে আলাদা ব্যক্তির হাতে। কাউন্সেলর Financial শেষ করেই বাড়ি যেতে পারেন; receptionist পরে এসে Registration খুলবেন। Auto-redirect থাকলে আগের ব্যক্তি অজান্তে পরের ডেস্কের পেজে চলে যেতেন।

---

## জার্নি A — ইলেকটিভ প্ল্যানড ভর্তি (পূর্বনির্ধারিত সার্জারি)

**যারা করবেন:** কাউন্সেলর → অ্যাডমিশন অফিসার → ওয়ার্ড নার্স
**শুরু:** পেশেন্ট PKGC প্যাকেজ + সার্জারির তারিখ লক করেছেন
**ফলাফল:** রোগী ওয়ার্ডে ভর্তি, সার্জারির জন্য প্রস্তুত

### A.1 — অ্যাডমিশন রিকোয়েস্ট তৈরি

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| A.1.1 | `/PAMS/PatientAdmissionRequest` → **New Request** | অনুরোধ ফর্ম খোলে | — |
| A.1.2 | Patient: Search বক্সে রোগীর মোবাইল লিখুন → ড্রপডাউন থেকে নাম বেছে নিন | নাম + MRN পূরণ হয় | — |
| A.1.3 | Source = `Elective`, Department = `Cardiology`, Doctor = Dr. X, AdmissionType = Elective | ফর্ম ভ্যালিড | — |
| A.1.4 | Reason = `CABG planned`, Priority = `Medium`, AdvanceAmount = ২০,০০০ | — | — |
| A.1.5 | **Save** ক্লিক | "Patient Admission Request added — review and accept on Planned Admissions" টোস্ট, রিডাইরেক্ট হয় Planned Admissions-এ | `SELECT TOP 1 * FROM pams_admission_requests ORDER BY Created DESC` — Source='Elective', PipelineStatus='Pending' |

### A.2 — Planned Admissions থেকে Accept

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| A.2.1 | `/PAMS/PlannedAdmissions` → তালিকায় নতুন রোগী | রোগী দেখাবে | — |
| A.2.2 | **Accept** বাটনে ক্লিক | "Request accepted — proceeding to admission checklist" টোস্ট, রিডাইরেক্ট AdmissionChecklist-এ | `SELECT TOP 1 * FROM pcare_patient_admissions ORDER BY Created DESC` — Status=Admitted; `pams_admission_requests.PipelineStatus='Accepted'` |

### A.3 — Pre-Admission Workup

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| A.3.1 | `/PAMS/PreAdmissionWorkup?admissionId=<id>` | দুটি কলাম — Pre-Op Investigations + Documentation | — |
| A.3.2 | প্রতিটি আইটেম **Order** → **Complete** ক্লিক | আইটেম সবুজ হয়, সময় লেখা থাকে | `pams_pre_admission_workups` রো আপডেট হয় |

### A.4 — Cost Estimation + Financial Clearance

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| A.4.1 | `/PAMS/PatientCostEstimation/Add` → Patient/Department/Doctor পূরণ → AdditionalCost = ১৫০০০ → **Save** | "Patient Cost Estimation Added Successfully" টোস্ট। **লাইভ রো** Index-এ দেখাবে (আগের ডামি ডেটা বদলে) | `SELECT TOP 1 * FROM pams_cost_estimations ORDER BY Created DESC` |
| A.4.2 | `/PAMS/FinancialClearance?admissionId=<id>` → Amount=২০০০০, Mode=Cash → **Capture** | "Cleared" স্ট্যাটাস দেখাবে | `pams_financial_clearances.Status='Cleared'` |

### A.5 — Register Patient + Admission Checklist

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| A.5.1 | `/PAMS/RegisterPatient` → পরিচয় যাচাই → wristband print ৩ কপি | "Verified" দেখাবে | — |
| A.5.2 | `/PAMS/AdmissionChecklist?admissionId=<id>` খোলে (Accept থেকে অটো আসে) | ৮-stage আকর্ডিয়ন স্বয়ংক্রিয়ভাবে আইটেম লোড করে | `pams_admission_checklist_items` রো ইনসার্ট |
| A.5.3 | প্রতিটি আইটেম **Mark Cleared** | প্রগ্রেস বার ১০০% হয় | সবগুলোতে `IsCleared=1`, ClearedAt set |
| A.5.4 | সব ক্লিয়ার হলে অটো রিডাইরেক্ট PatientOrientation-এ | "All gates cleared — proceeding to orientation" টোস্ট | — |

### A.6 — Patient Orientation + Active Admission

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| A.6.1 | `/PAMS/PatientOrientation?admissionId=<id>` → ১১টি টপিক চেকবক্স টিক → **Save** | "Saved" টোস্ট | `pams_patient_orientations` রো ইনসার্ট |
| A.6.2 | `/PAMS/ActiveAdmission?admissionId=<id>` | রোগীর পুরো স্ন্যাপশট — Vital, Lab, Consult টাইল | — |

> ✅ লাইভ-ডেটা চেক: `/PAMS/ActiveAdmission` (admissionId ছাড়া) তালিকায় এই রোগী **এখনই দেখা যাবে** — নাম পেতে প্রয়োজন হলে PatientID / Mobile fallback হবে।

---

## জার্নি B — Emergency Department থেকে ভর্তি

**যারা করবেন:** EmergencyStaff → WardNurse
**শুরু:** ED ডাক্তার disposition = Admit Ward
**ফলাফল:** স্ট্যান্ডার্ড ওয়ার্কআপ বাদ দিয়ে দ্রুত IPD-তে স্থানান্তর

### B.1 — ED-তে Disposition Admit

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| B.1.1 | `/EMERG/EdDisposition?arrivalId=<id>` খোলো | ফর্ম রোগীর তথ্য দিয়ে প্রি-পপুলেটেড | — |
| B.1.2 | Decision = `AdmitWard` সিলেক্ট → Department/Doctor/Bed Type দিন | — | — |
| B.1.3 | **Save** | অটো রিডাইরেক্ট `/PAMS/EmergencyAdmissions` | `emerg_dispositions` ইনসার্ট, `emerg_emergency_admits` ইনসার্ট, `arrival.Status='Admitted'` |

### B.2 — PAMS থেকে Accept

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| B.2.1 | `/PAMS/EmergencyAdmissions` → তালিকায় ED-forwarded রো | KPI টাইলে গণনা বাড়ে | — |
| B.2.2 | সারির **Accept** বাটনে ক্লিক → নিশ্চিত করো | "Emergency admission accepted — patient data carried over from ED" টোস্ট, রিডাইরেক্ট AdmissionChecklist-এ | `pcare_patient_admissions` ইনসার্ট, Status=Admitted; `emerg_emergency_admits.PatientAdmissionId` set; `TransferredAt` filled |

> ⚠️ যদি Accept-এর পর কিছু না হয় — উপরে লাল alert বক্স দেখুন। সাধারণত মানে আগের EMERG arrival-এ patient resolve হয়নি; `/EMERG/PatientArrival`-এ ফিরে গিয়ে রোগী যোগ করুন বা মোবাইল দিয়ে সার্চ করে select করুন।

---

## জার্নি C — Bed Auto-Match + Waiting List Promotion

**শুরু:** এখন কোনো ম্যাচিং বেড নেই
**ফলাফল:** রোগী ওয়েটিং লিস্টে; বেড খালি হলে অটো প্রমোশন

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| C.1 | `/PAMS/WaitingList` → **Add** | ফর্ম খোলে | — |
| C.2 | রোগী + বেড টাইপ + ক্লিনিক্যাল প্রায়োরিটি দিন → **Save** | সবুজ সারিতে যোগ হয় | `pams_waiting_list_entries` ইনসার্ট |
| C.3 | `/PAMS/WaitingList` → সারির **Allocate** বাটন | বেড 30 মিনিটের জন্য রিজার্ভ | `pams_admission_requests` থেকে কোনো রো `PipelineStatus='Accepted'`-এ যেতে পারে |
| C.4 | অপেক্ষার সময় থ্রেশহোল্ড অতিক্রম করলে badge **লাল** | — | — |

---

## জার্নি D — ভর্তি বাতিল (No-show / Clinical)

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| D.1 | `/PAMS/PamsCancellations` → **New** | বাতিল ফর্ম খোলে | — |
| D.2 | অনুরোধ সিলেক্ট, Reason = `No-show / Clinical / Financial / Personal` | — | — |
| D.3 | **Save** | তালিকায় রো যোগ হয় | `pams_admission_cancellations` ইনসার্ট; বেড WBM-এ ফ্রি হয় |
| D.4 | যদি ডিপোজিট নেয়া ছিল → ACC-তে রিফান্ড ওয়ার্কফ্লো | — | — |

---

## জার্নি E — External Transfer-In

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| E.1 | `/PAMS/ReferralHospital/Add` → হাসপাতালের নাম, কোড, ফোন → **Save** | "Referral Hospital Added Successfully" টোস্ট। তালিকায় **লাইভ রো** আসে (আগের ডামি ডেটার বদলে) | `SELECT TOP 1 * FROM pams_referral_hospitals ORDER BY Created DESC` |
| E.2 | `/PAMS/PatientAdmissionRequest/Add` → Source=`Transfer-In`, রেফারেল হাসপাতাল লিঙ্ক | — | — |
| E.3 | Doctor on call accept → বেড টাইপ নির্ধারণ → AdmissionChecklist | — | — |

---

## জার্নি F — Newborn Admission

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| F.1 | `/PCARE/BirthNotification` থেকে birth capture | newborn MRN auto-create | acare_patients নতুন রো |
| F.2 | `/PAMS/PatientAdmissionRequest/Add` → Source=`Newborn`, mother+baby auto-link | — | `pams_admission_requests` ইনসার্ট |
| F.3 | `/PAMS/RegisterPatient` → newborn wristband + mother-linked match code | — | — |

---

## জার্নি G — Discharge

| # | কাজ | স্ক্রিনে যা আসবে | ডেটাবেজ যাচাই |
|---|------|-------------------|----------------|
| G.1 | `/PCARE/PatientChart?patientId=<id>` → Fit for Discharge | ActiveAdmission-এ "discharge pending" badge | — |
| G.2 | Discharge desk final bill build → কো-পে collect | — | — |
| G.3 | Discharge summary print → take-home meds | — | — |
| G.4 | বেড **Dirty**-তে যায়; HK ক্লিনিং সিডিউল | — | `bed_allocations.VacatedAt` set; WBM bed Status=Cleaning |

---

## যেকোনো জায়গা থেকে নতুন এন্ট্রি যোগ করার ফ্লো

PAMS-এর প্রতিটি ধাপে একাধিক জায়গা থেকে এন্ট্রি শুরু হয়। নিচে দেওয়া তালিকা — কোথা থেকে শুরু করলে কী হবে:

| যেখান থেকে শুরু | যে ফর্ম খোলে | যা তৈরি হয় | পরবর্তী ধাপ |
|------------------|-----------------|----------------|---------------|
| `/PAMS/PatientAdmissionRequest/Add` | অ্যাডমিশন অনুরোধ | `pams_admission_requests` রো | `/PAMS/PlannedAdmissions` → Accept |
| `/PAMS/RegisterPatient` → "Continue to Admission Request" | একই অনুরোধ ফর্ম, রোগী প্রি-ফিল্ড | একই | একই |
| `/EMERG/EdDisposition` Decision=Admit | EmergencyAdmit + PAMS handoff | `emerg_emergency_admits` রো | `/PAMS/EmergencyAdmissions` → Accept |
| `/ACARE/Registration/Add` → returnUrl=PAMS | নতুন রোগী, returnUrl-এ ফিরে যায় | acare_patients রো | অনুরোধ ফর্মে patientId প্রি-ফিল্ড |
| `/PAMS/WaitingList/Add` | ওয়েটিং এন্ট্রি | `pams_waiting_list_entries` রো | বেড খালি হলে Allocate |
| `/PAMS/PatientCostEstimation/Add` | কস্ট এস্টিমেশন | `pams_cost_estimations` রো | Financial Clearance-এ প্রক্ষেপণ |
| `/PAMS/ReferralHospital/Add` | মাস্টার ডেটা | `pams_referral_hospitals` রো | Transfer-In অনুরোধে dropdown-এ আসে |
| `/PAMS/RiskPredictor/Add` | মাস্টার ডেটা | `pams_risk_predictors` রো | RiskScore-এ ব্যবহার |
| `/PAMS/SeedPams` → Seed Everything (PAMS) | সব ধাপের ডামি ডেটা | উপরের সব টেবিল ভর্তি | যেকোনো জার্নি শুরু |

---

## লাইভ ডেটা যাচাইয়ের চেকলিস্ট

ফর্ম সাবমিট করার পর তালিকা পেজে রো না দেখলে নিচের চেকলিস্ট দেখুন:

1. **PatientCostEstimation** — `/PAMS/PatientCostEstimation` Index-এ নতুন রো দেখাচ্ছে? ✅ (এই branch-এ লাইভ DB থেকে পড়ে)
2. **ReferralHospital** — `/PAMS/ReferralHospital` Index-এ নতুন রো দেখাচ্ছে? ✅
3. **RiskPredictor** — `/PAMS/RiskPredictor` Index-এ নতুন রো দেখাচ্ছে? ✅
4. **ActiveAdmission** — Patient column খালি? — Patient row-এ FirstName/LastName খালি হলে PatientID/Mobile fallback দেখায়।
5. **AdmissionChecklist** — admissionId ছাড়া পেজ খুললে এখন **picker list** দেখাবে, dead-end না।
6. **EmergencyAdmissions Accept** — "nothing happens" হলে এখন উপরে লাল toast দেখাবে কারণ সহ।

---

## রিলেটেড ডক

- [PAMS.md](../PAMS.md) — মূল মডিউল ম্যানুয়াল
- [PAMS-PAGE-GUIDE.md](PAMS-PAGE-GUIDE.md) — প্রতি পেজের বিস্তারিত ব্যাখ্যা
- [PAMS-CHECKLIST-ITEM-KEYS.md](PAMS-CHECKLIST-ITEM-KEYS.md) — চেকলিস্ট আইটেমের ক্যানোনিক্যাল কী
- [EMERG-JOURNEY-TEST-GUIDE.md](../EMERG/EMERG-JOURNEY-TEST-GUIDE.md) — EMERG-এর সমতুল্য গাইড (ইংরেজি)
