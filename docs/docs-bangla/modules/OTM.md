# OTM — Operating Theatre Management

**Module code:** `OTM`
**Area folder:** [HMS.Web/Areas/OTM/](../../HMS.Web/Areas/OTM/)
**Sidebar group:** *OT Management* · icon `fa fa-hospital-o` · order `9`
**Status:** 🟡 ~25% — stub কন্ট্রোলার, ২টি patient-safety hard gate সহ prototype লাইভ

---

## 1. সংক্ষিপ্ত বিবরণ

OTM সম্পূর্ণ surgical journey নিয়ন্ত্রণ করে — **case booking** থেকে **pre-op workup**, **intra-op WHO Safety Checklist**, **live anaesthesia record**, **implant tracking (UDI)**, এবং **PACU recovery** পর্যন্ত। দুটি স্ক্রিন হলো **patient-safety hard gate** — সম্পূর্ণ না হলে কোনো OR case এগুলো পার হতে পারে না: **Pre-Op Checklist** (১৮ আইটেম, ward-side) এবং **WHO Surgical Safety Checklist** (৩ ফেজ জুড়ে ১৯ আইটেম)। Override-এর জন্য Medical Director-এর sign-off লাগে।

প্রধান ব্যবহারকারী: **Doctor** (surgeon), **Nurse** (scrub/circulator), Anaesthetist। ডাউনস্ট্রিম নির্ভরতা: রক্তের জন্য [TRANS](TRANS.md), kit-এর জন্য [IMS](IMS.md), implant dispensing-এর জন্য [PHAR](PHAR.md), specimen-এর জন্য [LIS](LIS.md)।

---

## 2. মেনু ও সাবমেনু

```
OT Management (OTM)
├── Overview
│   ├── OT Dashboard                    → /OTM/OtDashboard
│   └── OT Live Status                  → /OTM/OtLiveStatus
├── Scheduling
│   ├── OT Request                      → /OTM/OTRequest
│   ├── OT Schedule                     → /OTM/OTSchedule
│   ├── Case Booking                    → /OTM/CaseBooking
│   └── Cancellations                   → /OTM/OtCancellations
├── Pre-Op
│   ├── Pre-Op Checklist                → /OTM/PreOpChecklist
│   ├── Anesthesia Clearance            → /OTM/AnesthesiaClearance
│   └── Surgical Kits                   → /OTM/SurgicalKits
├── Intra-Op
│   ├── WHO Safety Checklist            → /OTM/WhoChecklist
│   ├── Live Case                       → /OTM/LiveCase
│   ├── Anesthesia Record               → /OTM/AnesthesiaRecord
│   └── Implant Tracking                → /OTM/ImplantTracking
├── Post-Op
│   ├── PACU / Recovery                 → /OTM/Pacu
│   └── Specimen Tracking               → /OTM/SpecimenTracking
├── Pain Service
│   ├── Acute Pain Service              → /OTM/AccutePainService
│   └── Chronic Pain Service            → /OTM/ChronicPainService
├── Master Data
│   ├── Procedure                       → /OTM/Procedure
│   ├── Dossier Definition              → /OTM/DossierDefination
│   ├── Dossier Unit                    → /OTM/DossierUnit
│   └── Surgery Billing Policy          → /OTM/SurgeryBillingPolicy
└── Insights
    └── Reports                         → /OTM/OtReports
```

### URL রেফারেন্স

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/OTM/OtDashboard` | OT Dashboard | ৬টি KPI — cases today, utilization, on-time start, turnover time, cancellation rate, WHO compliance। |
| `/OTM/OtLiveStatus` | OT Live Status | সব ৫টি OT-এর রিয়েল-টাইম board — patient, procedure, surgeon, anaesthetist, scheduled vs actual, intra-op phase। TV mode। |
| `/OTM/OTRequest` | OT Request | OR slot-এর জন্য clinical request (booking-এর অপেক্ষায়)। |
| `/OTM/OTSchedule` | OT Master Schedule | Calendar grid — OTs × time-slots, drag-drop reschedule, conflict detection, block rules। |
| `/OTM/CaseBooking` | Case Booking | একটি case বুক করুন — patient, procedure, duration, priority, team, indication; ৮টি pre-flight check। |
| `/OTM/OtCancellations` | Cancellations | Reason code, lost OT time, RCA; target <5%। |
| `/OTM/PreOpChecklist` | Pre-Op Checklist | ১৮-আইটেম ward-side checklist — identity, consents, NPO, site marking, bath, jewellery, IV, antibiotic। **Hard gate।** |
| `/OTM/AnesthesiaClearance` | Anesthesia Clearance | ASA / Mallampati / technique / allergies / meds / RCRI; ৭ দিন বৈধ। |
| `/OTM/SurgicalKits` | Surgical Kits | [IMS](IMS.md) থেকে kit reservation-এর day-view; ঘাটতি sister-hospital transfer ট্রিগার করে। |
| `/OTM/WhoChecklist` | WHO Safety Checklist | ৩-ফেজ ১৯-আইটেম — Sign In / Time Out / Sign Out। **Hard gate — override-এর জন্য Medical Director লাগে।** |
| `/OTM/LiveCase` | Live Case | intra-op phase stepper এবং anaesthesia machine থেকে live vitals সহ রিয়েল-টাইম case detail। |
| `/OTM/AnesthesiaRecord` | Anesthesia Record | Auto-captured chart — প্রতি ৫ মিনিটে vitals, drug log, fluid balance, ventilator settings। |
| `/OTM/ImplantTracking` | Implant Tracking | UDI-tracked registry — manufacturer, lot, FDA UDI, expiry; nightly recall feed check; patient implant card। |
| `/OTM/Pacu` | PACU / Recovery | Aldrete score সহ ৮-bed PACU board; ward transfer-এর জন্য Aldrete-driven auto-evaluation। |
| `/OTM/SpecimenTracking` | Specimen Tracking | [LIS](LIS.md) Pathology-তে chain-of-custody; frozen section STAT ২০-মিনিট SLA। |
| `/OTM/AccutePainService` | Acute Pain Service | Post-op pain management round। |
| `/OTM/ChronicPainService` | Chronic Pain Service | Outpatient chronic pain clinic। |
| `/OTM/Procedure` | Procedure master | duration, fees, kit template সহ surgical procedure catalog। |
| `/OTM/DossierDefination` | Dossier Definition | Case dossier template definition। |
| `/OTM/DossierUnit` | Dossier Unit | Dossier unit categories। |
| `/OTM/SurgeryBillingPolicy` | Surgery Billing Policy | প্রতি procedure + payor Billing rules। |
| `/OTM/OtReports` | Reports | ৮টি রিপোর্ট — Daily Case, OT Utilization, First-Case On-Time, WHO Compliance, Implant Usage। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `otm` | Module root |
| `otm.schedule` | OT Schedule + Case Booking |
| `otm.case-booking` | Case Booking |
| `otm.anesthesia` | Anesthesia Clearance + Record |

কোনো নির্দিষ্ট C# constant নেই।

---

## 4. অ্যাক্সেসসহ Roles

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Doctor | ✅ | ✅ | ✅ | ⛔ | **Primary** — surgeon / anaesthetist |
| Nurse | ✅ | ✅ | ✅ | ⛔ | Scrub / circulator / PACU |

Slug pattern: `otm`, `pcare`।

---

## 5. মূল বৈশিষ্ট্য

- case booking-এ **৮টি pre-flight check** — slot, surgeon, anaesthetist, kit, implant, blood, clearance, pre-op।
- **দুটি hard gate** — ১৮-আইটেম Pre-Op Checklist এবং ১৯-আইটেম WHO Safety Checklist।
- **Live anaesthesia record** — machine থেকে প্রতি ৫ মিনিটে auto-captured vitals।
- nightly FDA/DGDA recall feed check সহ **UDI implant tracking**।
- ward transfer-এর জন্য auto-evaluation সহ **Aldrete-driven PACU**।
- STAT frozen-section ২০-মিনিট SLA সহ **Specimen chain-of-custody**।
- conflict detection এবং block scheduling rule সহ **Drag-drop schedule**।
- **OT Utilization, First-Case On-Time, Turnover Time** KPI।

---

## 6. ইউজার জার্নি (সম্পূর্ণ Workflow)

### Journey A — Elective Case: Booking → Theatre → PACU → Ward

**Actors:** Surgeon → Anaesthetist → Scrub Nurse → PACU Nurse · **Trigger:** নিশ্চিত করা elective package · **Outcome:** Case সম্পন্ন; patient ward-এ।

1. Surgeon `/OTM/CaseBooking`-এ বুক করে → patient, procedure, duration, team, date → ৮টি pre-flight check চলে।
2. `/OTM/OTSchedule`-এ slot নিশ্চিত → `/OTM/SurgicalKits`-এর মাধ্যমে [IMS](IMS.md) kit reserve; প্রয়োজনে [TRANS](TRANS.md) রক্তের request।
3. আগের দিন: anaesthetist `/OTM/AnesthesiaClearance` সম্পন্ন করে — ASA / Mallampati / RCRI — sign off করে।
4. সকালে: ward nurse ট্যাবলেটে `/OTM/PreOpChecklist`-এর ১৮ আইটেম সম্পন্ন করে — NPO, site marking, consents, antibiotic।
5. Patient-কে OR holding-এ নেওয়া হয় → `/OTM/WhoChecklist`-এ **WHO Sign In** (৭ আইটেম, anaesthetist-নেতৃত্বাধীন)।
6. Induction → **Time Out** (৭ আইটেম, surgeon-নেতৃত্বাধীন) → incision।
7. `/OTM/AnesthesiaRecord` auto vitals capture করে; `/OTM/LiveCase` board-এ intra-op phase দেখায়।
8. Implant বসানো → `/OTM/ImplantTracking` UDI barcode স্ক্যান করে, lot + expiry রেকর্ড করে।
9. Specimen → `/OTM/SpecimenTracking` — container, label, [LIS](LIS.md)-তে chain-of-custody।
10. **Sign Out** (৫ আইটেম, sister-নেতৃত্বাধীন) → patient `/OTM/Pacu`-তে → Aldrete ≥9 → [WBM](WBM.md)-এর মাধ্যমে ward-এ transfer।
11. Post-op: `/OTM/AccutePainService` round।

### Journey B — ED থেকে Emergency Case

**Actors:** ED Doctor → On-call Surgeon → OT Team · **Trigger:** তৎক্ষণাৎ OR প্রয়োজন এমন [EMERG](EMERG.md) trauma · **Outcome:** Case যোগ, theatre প্রস্তুত, patient অপারেশন।

1. ED doctor [EMERG](EMERG.md)-এ OT-এর request করে → `/OTM/OTRequest`-এ রো।
2. OT coordinator `/OTM/OTSchedule` খোলে → পরবর্তী elective bump করে বা reserved emergency slot ব্যবহার করে।
3. `/OTM/CaseBooking` Priority = Emergency দিয়ে expedited booking; ৮টি check চলে কিন্তু attestation দিয়ে clearance bypass করা যায়।
4. উপলব্ধ তথ্য দিয়ে WHO Sign In এগিয়ে যায়; সময়ের চাপেও site marking capture করা হয়।
5. Post-op পথ Journey A-এর মতো; প্রতিটি deviation case dossier-এ document করুন।

### Journey C — WHO Checklist Hard-Gate Override

**Actors:** Surgeon + Medical Director · **Trigger:** Checklist সম্পন্ন করা যায় না (যেমন, imaging পাওয়া যাচ্ছে না) · **Outcome:** Override লগ, সম্পূর্ণ অডিট সহ case এগিয়ে যায়।

1. Surgeon `/OTM/WhoChecklist`-এ unchecked আইটেম নিয়ে Time Out পার করার চেষ্টা করে → সিস্টেম block করে।
2. **Request Override** ক্লিক করে → justification capture করে → Medical Director-এ রুট করে।
3. MD কারণ সহ approve (বা decline) করে → override অডিট ট্রেইলে লগ হয়।
4. Case এগিয়ে যায়; M&M review-এর জন্য override flag করা হয়।

### Journey D — Case বাতিলকরণ

**Actors:** Surgeon / Anaesthetist · **Trigger:** Clinical deterioration, resource unavailable, patient decision · **Outcome:** Slot মুক্ত, lost time ট্র্যাক।

1. `/OTM/OtCancellations`-এ → case নির্বাচন করে → বাধ্যতামূলক reason code (Clinical / Resource / Patient / Administrative)।
2. Slot মুক্ত; emergency waitlist auto-promote হয়।
3. Kit [IMS](IMS.md)-এ ফেরত; un-crossed হলে রক্ত [TRANS](TRANS.md)-এ ফেরত।
4. মাসিক cancellation rate <5% target-এর বিপরীতে ট্র্যাক করা হয়।

### Journey E — Implant Recall

**Actors:** Biomedical / Compliance · **Trigger:** Nightly FDA/DGDA recall feed একটি patient implant-এর সাথে মেলে · **Outcome:** Patient-এর সাথে যোগাযোগ; action plan।

1. Nightly job recall feed parse করে → `/OTM/ImplantTracking` registry cross-reference করে।
2. Match compliance officer-কে alert ট্রিগার করে; patient-এর যোগাযোগের তথ্য retrieve হয়।
3. Patient-এর সাথে যোগাযোগ, explant / surveillance schedule; event লগ হয়।
4. `/OTM/OtReports` থেকে Regulator report তৈরি হয়।

### Journey F — Specimen STAT (Frozen Section)

**Actors:** Scrub Nurse → Pathologist · **Trigger:** Intra-op surgical সিদ্ধান্তে frozen section লাগে · **Outcome:** ফলাফল <20 min-এ।

1. `/OTM/SpecimenTracking` → specimen capture করে → **STAT** flag ২০-মিনিট SLA countdown ট্রিগার করে।
2. Porter সংগ্রহ করে → [LIS](LIS.md) Pathology pick up করে → frozen section process হয়।
3. ফলাফল OR-তে call back হয়; surgeon margin / resection সিদ্ধান্ত নেয়।
4. Turnaround লগ হয়; breach `/OTM/OtReports`-এ রিপোর্ট হয়।

### Journey G — PACU Aldrete Transfer

**Actors:** PACU Nurse → Ward Nurse · **Trigger:** Patient ward transfer-এর জন্য প্রস্তুত · **Outcome:** Handoff সহ patient স্থানান্তরিত।

1. PACU nurse `/OTM/Pacu`-তে প্রতি ১৫ মিনিটে Aldrete score দেয়।
2. Aldrete ≥9 + stable vitals → সিস্টেম **Ready for Transfer** flag করে।
3. Ward-কে call করা হয়; [WBM](WBM.md) transfer workflow যুক্ত হয়; handoff-এ dual sign-off।
4. পরবর্তী case-এর জন্য PACU bed মুক্ত হয়।

---

## 7. সম্পর্কিত মডিউল

- [PAMS](PAMS.md) — pre-op admission; post-op inpatient stay।
- [PCARE](PCARE.md) — consent, allergy, clinical orders।
- [TRANS](TRANS.md) — intra-op-এর জন্য blood products।
- [IMS](IMS.md) — surgical kit inventory এবং reservation।
- [LIS](LIS.md) — specimen processing।
- [PHAR](PHAR.md) — anaesthesia drug dispensing।
- [EMERG](EMERG.md) — emergency case routing।
- [WBM](WBM.md) — post-PACU bed transfer।

---

## 8. রেফারেন্স ডকুমেন্ট

- Menu structure: [HMS.Web/docs/all/OTM_Menu_Structure.md](../../HMS.Web/docs/all/OTM_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/OTM_Task_List.md](../../HMS.Web/docs/all/OTM_Task_List.md)
- Prototype: [HMS.Web/docs/all/OTM_Prototype.html](../../HMS.Web/docs/all/OTM_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#otm--operating-theatre-management)
