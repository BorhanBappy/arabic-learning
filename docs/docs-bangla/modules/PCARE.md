# PCARE — Patient Care

**মডিউল কোড:** `PCARE`
**এরিয়া ফোল্ডার:** [HMS.Web/Areas/PCARE/](../../HMS.Web/Areas/PCARE/)
**সাইডবার গ্রুপ:** *Patient Care* · icon `fa fa-heartbeat` · order `4`
**স্ট্যাটাস:** 🟢 ~৯৫% সম্পূর্ণ

---

## 1. সংক্ষিপ্ত বিবরণ

PCARE হলো **ক্লিনিক্যাল ওয়ার্কস্পেস** — [ACARE](ACARE.md)-এ রোগী রেজিস্টার হওয়ার পর যেখানে ডাক্তার ও নার্স তাঁদের আসল কাজ করেন। এতে থাকে কনসালটেশন, প্রেসক্রিপশন, ভাইটালস, নার্সিং নোট, অ্যালার্জি, ডায়াগনোসিস, প্রসিডিউর, ইনভেস্টিগেশন, ইমিউনাইজেশন, চার্ট, এবং বেডসাইড ডিভাইস রেকর্ডিং। প্রতিটি PCARE রেকর্ড একটি ACARE ভিজিট/অ্যাপয়েন্টমেন্টের সাথে যুক্ত থাকে।

প্রধান ব্যবহারকারী: **Doctor**, **Nurse**, **WardNurse**।

---

## 2. মেনু ও সাবমেনু

```
Patient Care
├── Clinical Workspace
│   ├── Consultation                  → /PCARE/Consultation
│   ├── Doctor Profile                → /PCARE/DoctorProfile
│   └── Customer (Patient clinical)   → /PCARE/Customer
├── Clinical Master Data
│   ├── Complaint                     → /PCARE/Complaint
│   ├── Disease                       → /PCARE/Disease
│   ├── Diagnosis Department          → /PCARE/DiagnosisDepartment
│   ├── Diagnosis Test                → /PCARE/DiagnosisTest
│   ├── Investigation                 → /PCARE/Investigation
│   ├── Procedure                     → /PCARE/Procedure
│   ├── Procedure Recording           → /PCARE/ProcedureRecording
│   ├── Medical Service               → /PCARE/MedicalService
│   ├── Exercise                      → /PCARE/Exercise
│   └── Dosage                        → /PCARE/Dosage
├── Medicine
│   ├── Medicine Information          → /PCARE/MedicineInformation
│   ├── Medicine Manufacturer         → /PCARE/MedicineManufacturer
│   ├── Generic Type                  → /PCARE/GenericType
│   └── Generic Type Medicine         → /PCARE/GenericTypeMedicine
├── Infection & Allergy
│   ├── Allergy                       → /PCARE/Allergy
│   ├── Infection Type                → /PCARE/InfectionType
│   ├── Infection Category            → /PCARE/InfectionCategory
│   ├── Infection Category Type       → /PCARE/InfectionCategoryType
│   └── Child Infection Category      → /PCARE/ChildInfectionCategory
├── Immunization & Birth
│   ├── Immunization                  → /PCARE/Immunization
│   └── Birth Notification            → /PCARE/BirthNotification
├── Ward / Bed Catalog
│   ├── Bed Type                      → /PCARE/BedType
│   ├── Bed Status                    → /PCARE/BedStatus
│   └── Bed Gender                    → /PCARE/BedGender
├── Lab / DICOM
│   ├── Lab Result                    → /PCARE/LabResult
│   ├── Lab Test Type                 → /PCARE/LabTestType
│   └── DICOM Image                   → /PCARE/DicomImage
├── Insurance
│   ├── Health Insurance              → /PCARE/HealthInsurance
│   └── Patient Health Insurance      → /PCARE/PatientHealthInsurance
├── Equipment & Devices
│   ├── Equipment                     → /PCARE/Equipment
│   └── Device Recording              → /PCARE/DeviceRecording
└── Other
    ├── MRD Request Type              → /PCARE/MRDRequestType
    └── Seed (UAT)                    → /PCARE/Seed
```

### URL রেফারেন্স

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/PCARE/Consultation` | Consultation | ট্যাব-ভিত্তিক ক্লিনিক্যাল ওয়ার্কস্পেস: Complaint · Exam · Diagnosis · Rx · Advice · Follow-up। |
| `/PCARE/DoctorProfile` | Doctor Profile | ডাক্তারের নিজস্ব ভিউ — আজকের শিডিউল, পেন্ডিং রিভিউ, ড্যাশবোর্ড টাইল। |
| `/PCARE/Customer` | Customer (Patient clinical) | ক্লিনিক্যাল রোগী ভিউ (ACARE-র শুধু-ডেমোগ্রাফিক ভিউ থেকে আলাদা)। |
| `/PCARE/Complaint` | Complaint master | কনসালটেশনের tab 1-এ ব্যবহৃত chief-complaint ক্যাটালগ। |
| `/PCARE/Disease` | Disease master | ডায়াগনোসিস পিকারের জন্য ICD-সমন্বিত রোগের তালিকা। |
| `/PCARE/DiagnosisDepartment` | Diagnosis Department | ডায়াগনস্টিক টেস্টের জন্য ডিপার্টমেন্ট বাকেট (Path/Micro/Radiology)। |
| `/PCARE/DiagnosisTest` | Diagnosis Test | প্রতিটি diagnosis department-এর অধীন আলাদা টেস্ট। |
| `/PCARE/Investigation` | Investigation master | অর্ডারযোগ্য ইনভেস্টিগেশন যা [LIS](LIS.md)-এ যায়। |
| `/PCARE/Procedure` | Procedure master | Minor-OT / বেডসাইড প্রসিডিউর ক্যাটালগ (ফি সহ)। |
| `/PCARE/ProcedureRecording` | Procedure Recording | রোগীপ্রতি সম্পন্ন প্রসিডিউরের লগ (কে/কখন/নোট)। |
| `/PCARE/MedicalService` | Medical Service | ক্লিনিক্যাল সার্ভিস মাস্টার (ACARE-র সাথে শেয়ার করা)। |
| `/PCARE/Exercise` | Exercise | ডিসচার্জ অ্যাডভাইসে সুপারিশকৃত ফিজিও / রিহ্যাব এক্সারসাইজ টেমপ্লেট। |
| `/PCARE/Dosage` | Dosage | Rx-এ ব্যবহৃত ডোজেজ ক্যাটালগ (1-0-1, SOS, HS ইত্যাদি)। |
| `/PCARE/MedicineInformation` | Medicine Information | generic, manufacturer, strength, route সহ মাস্টার ড্রাগ তালিকা। |
| `/PCARE/MedicineManufacturer` | Medicine Manufacturer | drug-info রেকর্ডে ব্যবহৃত ওষুধ প্রস্তুতকারক। |
| `/PCARE/GenericType` | Generic Type | জেনেরিক শ্রেণিবিন্যাস (antibiotic, analgesic ইত্যাদি)। |
| `/PCARE/GenericTypeMedicine` | Generic Type Medicine | ওষুধ ও generic type-এর মধ্যে many-to-many ম্যাপিং। |
| `/PCARE/Allergy` | Allergy | রোগীপ্রতি অ্যালার্জি রেজিস্ট্রি — সর্বত্র লাল ব্যানার দেখায়। |
| `/PCARE/InfectionType` | Infection Type | ইনফেকশন শ্রেণিবিন্যাসের প্যারেন্ট। |
| `/PCARE/InfectionCategory` | Infection Category | ইনফেকশন ক্যাটাগরি (MRSA, VRE ইত্যাদি)। |
| `/PCARE/InfectionCategoryType` | Infection Category Type | category ও type-এর মধ্যে লিংক টেবিল। |
| `/PCARE/ChildInfectionCategory` | Child Infection Category | প্যারেন্ট infection category-র অধীন সাব-ক্যাটাগরি। |
| `/PCARE/Immunization` | Immunization | ভ্যাকসিন শিডিউল ও প্রয়োগের লগ (শিশু-কেন্দ্রিক)। |
| `/PCARE/BirthNotification` | Birth Notification | মায়ের MRN-এর সাথে যুক্ত নবজাতকের রেকর্ড — civil registration-এ যায়। |
| `/PCARE/BedType` | Bed Type | বেড ক্লাস মাস্টার (General / Cabin / ICU / ICCU / CCU)। |
| `/PCARE/BedStatus` | Bed Status | স্ট্যাটাস মান (Available / Occupied / Dirty / Reserved / Maintenance)। |
| `/PCARE/BedGender` | Bed Gender | বেডপ্রতি লিঙ্গ সীমাবদ্ধতা (Male / Female / Any)। |
| `/PCARE/LabResult` | Lab Result | রোগীমুখী ল্যাব রেজাল্ট ভিউয়ার ([LIS](LIS.md) থেকে পড়ে)। |
| `/PCARE/LabTestType` | Lab Test Type | ল্যাব test-type মাস্টার (রেজাল্ট প্রদর্শনের গ্রুপিং)। |
| `/PCARE/DicomImage` | DICOM Image | FellowOakDicom দিয়ে ব্রাউজারের ভেতরেই DICOM ভিউয়ার। |
| `/PCARE/HealthInsurance` | Health Insurance | ইনস্যুরেন্স প্রোভাইডার ক্যাটালগ। |
| `/PCARE/PatientHealthInsurance` | Patient Health Insurance | রোগীর সক্রিয় ইনস্যুরেন্স পলিসি (policy no, validity, sum insured)। |
| `/PCARE/Equipment` | Equipment | ক্লিনিক্যাল ইকুইপমেন্ট ক্যাটালগ (monitor, ventilator)। |
| `/PCARE/DeviceRecording` | Device Recording | বেডসাইড ডিভাইস থেকে নেওয়া রিডিং (vitals, ECG strip)। |
| `/PCARE/MRDRequestType` | MRD Request Type | Medical Records Department-এর রিকোয়েস্ট ক্যাটাগরি। |
| `/PCARE/Seed` | UAT Seed | টেস্টিংয়ের জন্য মাস্টার ডেটা + ডেমো admission সিড করে। |

---

## 3. পারমিশন

| Slug | স্কোপ |
|------|-------|
| `pcare` | মডিউল রুট |
| `pcare.consultation` | Consultation পেজ |
| `pcare.prescription` | Prescription প্যাড |
| `pcare.vitals` | Vitals ক্যাপচার |
| `pcare.nursing-note` | Nursing note |
| `pcare.doctor-profile` | Doctor Profile পেজ |

সম্পর্কিত C# permission constant ([Permissions.cs](../../HMS.Common/Values/Permissions.cs) Settings ক্লাস থেকে):

| C# constant | Slug |
|-------------|------|
| `Permissions.Settings.DiseaseConfiguration` | `Permissions.Conf.Disease` |
| `Permissions.Settings.ProcedureConfiguration` | `Permissions.Conf.Procedure` |
| `Permissions.Settings.InvestigationConfiguration` | `Permissions.Conf.Investigation` |
| `Permissions.Settings.ImmunizationConfiguration` | `Permissions.Conf.Immunization` |
| `Permissions.Settings.MedicineInformationConfiguration` | `Permissions.Conf.MedicineInformation` |
| `Permissions.Settings.PatientChartConfiguration` | `Permissions.Conf.PatinetChart` |
| `Permissions.Settings.HealthInsuranceConfiguration` | `Permissions.Conf.HealthInsurance` |

---

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | নোট |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | সম্পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Doctor | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — consultation, Rx, diagnosis |
| Nurse | ✅ | ✅ | ✅ | ⛔ | Vitals, nursing note, রোগী |
| WardNurse | ✅ | ✅ | ✅ | ⛔ | [WBM](WBM.md) + [PAMS](PAMS.md) সহ বর্ধিত |
| EmergencyStaff | ✅ | ✅ | ✅ | ⛔ | PCARE + [EMERG](EMERG.md) |

গ্রান্ট প্যাটার্ন: `pcare`, `prescription`, বা `patient` slug-এর সাথে মেলে এমন রোল ([SeedData_Summary.md](../SeedData_Summary.md#c-role--permission-mapping) দেখুন)।

---

## 5. মূল ফিচার

- **Consultation screen** — ট্যাব-ভিত্তিক: Complaint · Examination · Diagnosis · Rx · Advice · Follow-up।
- **Prescription** — generic/brand টগল, dosage পিকার, বাংলা Unicode সাপোর্ট, signature/print সহ।
- **Investigation order** লাইন সরাসরি LIS অর্ডার তৈরি করে।
- **Vitals** + **Nursing Note** টাইমলাইন পরের ভিজিটে ডাক্তার দেখতে পান।
- **Allergy** ফ্ল্যাগ সর্বত্র রোগীর প্রোফাইলে লাল ব্যানার হিসেবে দেখায়।
- রেডিওলজি রিডের জন্য **DICOM Image** ভিউয়ার ([RIS](RIS.md) ইন্টিগ্রেশন)।
- শিশু কেসের জন্য **Immunization** শিডিউল ট্র্যাকিং।
- **Birth Notification** মায়ের MRN-এর সাথে যুক্ত করে নবজাতকের রেকর্ড রাখে।

---

## 6. ইউজার জার্নি (সম্পূর্ণ ওয়ার্কফ্লো)

### Journey A — OPD কনসালটেশন (ACARE অ্যাপয়েন্টমেন্ট থেকে)

**সংশ্লিষ্ট ব্যক্তি:** Doctor · **ট্রিগার:** কনফার্মড ACARE অ্যাপয়েন্টমেন্ট প্রস্তুত · **ফলাফল:** Rx ইস্যু, অ্যাডভাইস দেওয়া, ভিজিট settle করার জন্য প্রস্তুত।

1. Doctor `/PCARE/DoctorProfile` খোলেন → আজকের অ্যাপয়েন্টমেন্ট কিউ দেখা যায়। পরের রোগীর ওপর **Start** ক্লিক করেন।
2. `/PCARE/Consultation` রোগীর কনটেক্সট সহ খোলে (MRN, বয়স, allergy ব্যানার, বাঁ দিকে আগের ভিজিটের টাইমলাইন)।
3. **Tab 1 — Complaint**: ডাক্তার `/PCARE/Complaint` মাস্টার থেকে বাছেন বা ফ্রি-টাইপ করেন, duration/severity যোগ করেন।
4. **Tab 2 — Examination**: vitals (BP, pulse, temp, SpO2), সিস্টেম পরীক্ষার নোট নেন।
5. **Tab 3 — Diagnosis**: `/PCARE/Disease` (ICD-সমন্বিত) থেকে রোগ বাছেন → provisional বনাম confirmed।
6. **Tab 4 — Prescription**: প্রতিটি ওষুধের জন্য `/PCARE/MedicineInformation` থেকে বাছেন → `/PCARE/Dosage` থেকে dosage (1-0-1 / SOS / HS) → duration → instructions। Generic/brand টগল আছে।
7. **Tab 5 — Advice**: `/PCARE/Exercise` থেকে এক্সারসাইজ প্ল্যান, ডায়েট অ্যাডভাইস, ফলো-আপ তারিখ বাছেন।
8. **Tab 6 — Investigations**: `/PCARE/Investigation` মাস্টার থেকে টেস্ট যোগ করেন → প্রতিটি টেস্ট সারি স্বয়ংক্রিয়ভাবে [LIS](LIS.md)-এ একটি **lab order** এবং/অথবা [RIS](RIS.md)-এ একটি **imaging order** তৈরি করে।
9. **Save & Print** ক্লিক করেন → ডাক্তারের signature সহ prescription প্রিন্ট হয় (ACARE ডাক্তার প্রোফাইলে আপলোড করা)।
10. ACARE অ্যাপয়েন্টমেন্ট সারি স্বয়ংক্রিয়ভাবে **Settled**-এ যায়; dispensing-এর জন্য Rx [PHAR](PHAR.md)-এ দৃশ্যমান হয়।

### Journey B — ইনপেশেন্ট ওয়ার্ড রাউন্ড

**সংশ্লিষ্ট ব্যক্তি:** Doctor + WardNurse · **ট্রিগার:** ডাক্তার রাউন্ডের জন্য ওয়ার্ডে আসেন · **ফলাফল:** প্রোগ্রেস নোট, med reconciliation, নতুন অর্ডার।

1. Doctor `/PCARE/Customer` খোলেন → ওয়ার্ড দিয়ে ফিল্টার করেন ([WBM](WBM.md) bed map থেকে জাম্প)।
2. প্রতিটি বেডের জন্য **আগের নোট** টাইমলাইন, **vitals** (`/PCARE/DeviceRecording`-এ নার্স-ক্যাপচার করা), **lab results** (`/PCARE/LabResult`) রিভিউ করেন।
3. imaging অর্ডার করা থাকলে `/PCARE/DicomImage` খোলেন → ব্রাউজারের ভেতরেই DICOM ভিউয়ার।
4. **Progress Note**, **নতুন অর্ডার** (meds / investigations / procedures) লেখেন।
5. নতুন Rx অর্ডার PHAR-এ যায়; investigation LIS/RIS-এ; procedure `/PCARE/ProcedureRecording`-এ শিডিউল হয়।
6. **WardNurse** বেডের চার্ট খোলেন → নতুন অর্ডার সম্পাদন করেন, প্রয়োগ ডকুমেন্ট করেন, পরের রাউন্ডের vitals ক্যাপচার করেন।

### Journey C — শিশু ইমিউনাইজেশন ভিজিট

**সংশ্লিষ্ট ব্যক্তি:** Doctor / Nurse · **ট্রিগার:** নির্ধারিত ভ্যাকসিনের জন্য শিশুকে আনা হলো · **ফলাফল:** ভ্যাকসিন প্রয়োগ, পরের ডোজের অ্যালার্ট সেট।

1. **Patient Type = Paediatric** দিয়ে [ACARE](ACARE.md)-এ রেজিস্ট্রেশন।
2. `/PCARE/Immunization`-এ → রোগী বাছেন → শিডিউল বয়স অনুযায়ী due তারিখসহ **EPI + optional vaccines** দেখায়।
3. আজকের due ভ্যাকসিন সিলেক্ট করেন → vial batch no, route, site ক্যাপচার করেন → **Administer**।
4. সিস্টেম স্বয়ংক্রিয়ভাবে পরের ডোজ শিডিউল করে এবং due-র 7 দিন আগে (ALERT দিয়ে) SMS রিমাইন্ডার পাঠায়।
5. adverse event হলে নার্স নোট নেন; ফ্ল্যাগ ডাক্তার রিভিউ ট্রিগার করে।

### Journey D — নবজাতক Birth Notification

**সংশ্লিষ্ট ব্যক্তি:** Ward Staff · **ট্রিগার:** ডেলিভারি সম্পন্ন · **ফলাফল:** নবজাতকের MRN তৈরি + civil-registration প্যাকেট।

1. `/PCARE/BirthNotification/Add` → **মায়ের MRN** লিংক করে, শিশুর ওজন, লিঙ্গ, জন্মের সময়, APGAR, উপস্থিত ডাক্তার ক্যাপচার করে।
2. সিস্টেম স্বয়ংক্রিয়ভাবে ACARE-এ **নবজাতকের MRN** তৈরি করে → parent-child লিংক সংরক্ষিত থাকে।
3. civil registration কর্তৃপক্ষের জন্য **Birth Notification সার্টিফিকেট** প্রিন্ট করে।
4. নবজাতক স্বয়ংক্রিয়ভাবে `/PCARE/Immunization` শিডিউলে Day-0 ভ্যাকসিন due সহ দেখা যায়।

### Journey E — Allergy ফ্ল্যাগ ক্যাপচার (রোগীপ্রতি একবার)

**সংশ্লিষ্ট ব্যক্তি:** Doctor / Nurse · **ট্রিগার:** রোগী প্রথম ভিজিটে ওষুধ/খাবারের অ্যালার্জি জানান · **ফলাফল:** সর্বত্র লাল ব্যানার ওঠে।

1. `/PCARE/Consultation`-এ ডাক্তার **Allergy** অ্যাকশন ক্লিক করেন → এই MRN-এর জন্য `/PCARE/Allergy/Add` খোলে।
2. অ্যালার্জেন (drug / food / other), reaction বর্ণনা, severity ক্যাপচার করেন।
3. এই মুহূর্ত থেকে এই রোগীর প্রতিটি PCARE, ACARE, PAMS ও PHAR স্ক্রিনের উপরে **লাল allergy ব্যানার** দেখা যায়।
4. PHAR dispensing override + কারণ ছাড়া অ্যালার্জেনের সাথে মেলে এমন ওষুধ দিতে অস্বীকার করে।

### Journey F — Lab / DICOM রেজাল্ট রিভিউ

**সংশ্লিষ্ট ব্যক্তি:** Doctor · **ট্রিগার:** রেজাল্ট পাওয়া গেছে · **ফলাফল:** রিভিউ, acknowledge, annotate।

1. `/PCARE/LabResult` রিভিউয়ের অপেক্ষায় থাকা রেজাল্ট তালিকাভুক্ত করে (লাল = critical value)।
2. ডাক্তার একটি সারিতে ক্লিক করেন → reference range সহ পূর্ণ রিপোর্ট → **Acknowledge** ক্লিক করেন।
3. imaging-এর জন্য `/PCARE/DicomImage` DICOM ভিউয়ার খোলে → ডাক্তার annotate, measure, window/level করতে পারেন।
4. লিখিত রিপোর্ট (RIS-দিক) ইনলাইনে দেখা যায়; ডাক্তার এখান থেকেই সরাসরি একটি **follow-up appointment** তৈরি করতে পারেন।

### Journey G — ক্লিনিক্যাল মাস্টার ডেটা রক্ষণাবেক্ষণ (admin)

**সংশ্লিষ্ট ব্যক্তি:** Admin / Clinical Lead · **ট্রিগার:** নতুন ওষুধ / নতুন টেস্ট / নতুন রোগ · **ফলাফল:** মাস্টার ডেটা আপডেট, সব ক্লিনিশিয়ানের কাছে দৃশ্যমান।

1. Admin সংশ্লিষ্ট মাস্টার খোলেন (`/PCARE/MedicineInformation`, `/PCARE/Disease`, `/PCARE/Investigation` ইত্যাদি)।
2. **New** ক্লিক করেন → ফিল্ড পূরণ করেন → **Save**।
3. আইটেম সাথে সাথে Consultation স্ক্রিনের পিকারে সিলেক্টযোগ্য হয় (restart লাগে না — পিকার DB query করে)।

---

## 7. সম্পর্কিত মডিউল

- [ACARE](ACARE.md) — রোগী + অ্যাপয়েন্টমেন্ট upstream।
- [LIS](LIS.md) — এখানে অর্ডার করা investigation ওখানে যায়।
- [RIS](RIS.md) — imaging অর্ডার, DICOM ভিউয়ার।
- [PHAR](PHAR.md) — ফার্মেসি Rx থেকে dispense করে।
- [PAMS](PAMS.md) / [WBM](WBM.md) — ইনপেশেন্ট চার্ট একই PCARE এনটিটি ব্যবহার করে।
- [EMERG](EMERG.md) — জরুরি কনসালটেশন একই consultation স্ক্রিন ব্যবহার করে।

---

## 8. রেফারেন্স ডকুমেন্ট

- ফিচার তালিকা: [HMS.Web/docs/all/PCARE_Feature_List.md](../../HMS.Web/docs/all/PCARE_Feature_List.md)
- টাস্ক তালিকা: [HMS.Web/docs/all/PCARE_Task_List.md](../../HMS.Web/docs/all/PCARE_Task_List.md)
- প্রোটোটাইপ: [HMS.Web/docs/all/PCARE_Prototype.html](../../HMS.Web/docs/all/PCARE_Prototype.html)
- মেনু ইনডেক্স: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#pcare--patient-care)
