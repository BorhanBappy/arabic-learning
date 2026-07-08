# LIS — Laboratory Information System

**Module code:** `LIS`
**Area folder:** [HMS.Web/Areas/LIS/](../../HMS.Web/Areas/LIS/)
**Sidebar group:** *Laboratory* · icon `fa fa-flask` · order `11`
**Status:** 🟡 ~60% — core workflow চালু; peripheral features বাকি

---

## 1. সংক্ষিপ্ত পরিচিতি

LIS-এর অধীনে থাকে সম্পূর্ণ ল্যাবরেটরি ওয়ার্কফ্লো — **phlebotomy → sample reception → result entry → review → certification → delivery**। অর্ডার আসে [PCARE](PCARE.md) consultations, [EMERG](EMERG.md) ED orders, [OTM](OTM.md) intra-op, এবং [PAMS](PAMS.md) admissions থেকে। প্রতিটি sample একটি **single barcode per tube** বহন করে (per test নয়); barcode একটি SampleId এনকোড করে যা স্ক্যান করলে সম্পূর্ণ context-এ রিজলভ হয়। প্রতিটি result একটি QC run-এর সাথে বাঁধা; QC ব্যর্থ হলে Westgard rules রিলিজ ব্লক করে; critical values অর্ডারকারী ডাক্তার + নার্সকে রিয়েল-টাইম alert ট্রিগার করে।

প্রধান ব্যবহারকারী: **LabTechnician** (sample, entry, review), **Pathologist** / সিনিয়র টেকনিশিয়ান (certification)। Sample collection হতে পারে walk-in, inpatient, বা home-service।

---

## 2. মেনু ও সাবমেনু

```
Laboratory (LIS)
├── Dashboard                           → /LIS/LabOrder (default entry)
├── Orders & Samples
│   ├── Lab Order                       → /LIS/LabOrder
│   ├── Lab Test                        → /LIS/LabTest
│   ├── Lab Service                     → /LIS/LabService
│   ├── Specimen                        → /LIS/Specimen
│   ├── Container                       → /LIS/Container
│   └── Container Type                  → /LIS/ContainerType
├── Equipment & Reagents
│   ├── Equipment                       → /LIS/Equipment
│   ├── Staining                        → /LIS/Staining
│   └── Antibiotics                     → /LIS/Antibiotics
├── Microbiology
│   ├── Organism                        → /LIS/Organism
│   └── SNOMED                          → /LIS/Snomed
├── Master Data
│   ├── Barcode Print Configurator      → /LIS/BarcodePrintConfigurator
│   ├── Lab Result Configurator         → /LIS/LabResultConfigurator
│   ├── Lab Sample Configurator         → /LIS/LabSampleConfigurator
│   ├── Reflex Test Configurator        → /LIS/ReflexTestConfigurator
│   ├── Profile Parameter               → /LIS/ProfileParameter
│   └── Control Profile                 → /LIS/ControlProfile
```

### URL Reference

| Route | Page | কী কাজের জন্য |
|-------|------|---------------|
| `/LIS/LabOrder` | Lab Order | Phlebotomy worklist + sample reception + স্ট্যাটাস কলামসহ (InProcess / Awaiting Review / Awaiting Certification / Certified) result processing worklist। |
| `/LIS/LabTest` | Lab Test master | Test catalog — code, name, container, method, units, reference range, workstation। |
| `/LIS/LabService` | Lab Service | Billable lab service (pricing-এর জন্য [ACARE](ACARE.md) service master-এ লিংক)। |
| `/LIS/Specimen` | Specimen master | Specimen types — blood / urine / stool / sputum / swab / tissue। |
| `/LIS/Container` | Container master | ফিজিক্যাল containers / tubes। |
| `/LIS/ContainerType` | Container Type | টিউব রঙের টাইপ — Purple EDTA, Red SST, Blue Citrate, Grey Fluoride, Yellow ACD। |
| `/LIS/Equipment` | Equipment | Analyser master — chemistry / haematology / micro benches। |
| `/LIS/Staining` | Staining | Histopath ও micro-এর জন্য stain master। |
| `/LIS/Antibiotics` | Antibiotics | Sensitivity report-এর জন্য antibiotic panel master। |
| `/LIS/Organism` | Organism master | Micro organism lookup। |
| `/LIS/Snomed` | SNOMED | Micro / histopath-এর জন্য SNOMED CT coding master। |
| `/LIS/BarcodePrintConfigurator` | Barcode Print Config | Code-128 thermal printer-এর জন্য label layout configurator। |
| `/LIS/LabResultConfigurator` | Result Config | প্রতি test-এ result entry form + validation + flag rules। |
| `/LIS/LabSampleConfigurator` | Sample Config | প্রতি test-এ container / tube / volume / stability rules। |
| `/LIS/ReflexTestConfigurator` | Reflex Config | Abnormal result → auto-order confirmatory test rules। |
| `/LIS/ProfileParameter` | Profile Parameter | Panel / profile composition (যেমন, CBC = HGB + RBC + WBC + PLT)। |
| `/LIS/ControlProfile` | Control Profile | QC control profile (Levey-Jennings / Westgard configuration)। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `lis` | Module root |
| `lis.order` | Lab Order + Phlebotomy |
| `lis.result` | Result Entry / Review / Certification |
| `lis.report` | Report Delivery + PDF |

কোনো ডেডিকেটেড C# permission constant নেই; slug প্যাটার্ন-ম্যাচ করে `lis`, `lab`।

---

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | মন্তব্য |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | সম্পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| LabTechnician | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — phlebotomy, entry, review |
| Doctor | ✅ | ⛔ | ⛔ | ⛔ | Certified results পড়া ([PCARE](PCARE.md)-এর মাধ্যমে) |

Slug প্যাটার্ন: `lis`, `lab`।

---

## 5. মূল ফিচার

- **Single barcode per tube** — SampleId এনকোড করে, স্ক্যানে সম্পূর্ণ order context-এ রিজলভ হয়।
- **Multi-tube collection** — একটি order একসাথে ৫টি tube প্রিন্ট করে; সবই একই order-এ লিংকড।
- reason picker সহ **Sample rejection** (Hemolyzed / Clotted / Insufficient / Wrong tube / Mislabeled / Leaked) এবং অর্ডারকারী ডাক্তার + phlebotomy-কে auto-notify।
- **Result status machine** — InProcess → Awaiting Review → Awaiting Certification → Certified।
- **Analyser interface** (HL7 / ASTM) — instrument সরাসরি result পুশ করে; কোনো manual entry নেই।
- **Reference range by age/sex/condition** — auto-flag H / L / HH / LL।
- **Critical value alert** — ISO 15189 অনুযায়ী ডাক্তার + নার্সকে popup।
- **Delta check** — শেষ result থেকে উল্লেখযোগ্য পরিবর্তন entry-তে সতর্ক করে।
- **QC-gated release** — QC ব্যর্থ হলে Westgard rules (1-3s, 2-2s, R-4s) result release ব্লক করে।
- **Reflex testing** — abnormal TSH স্বয়ংক্রিয়ভাবে T3/T4 অর্ডার করে।
- **EMR push on certify** — result স্বয়ংক্রিয়ভাবে [PCARE](PCARE.md) chart-এ নামে।
- **Cannot un-certify** — certification-এর পর শুধু addendum।

---

## 6. ব্যবহারকারীর যাত্রা (সম্পূর্ণ ওয়ার্কফ্লো)

### Journey A — Routine OPD Lab Order (CBC + Lipid)

**Actors:** Doctor → Phlebotomist → Technician → Pathologist · **Trigger:** ডাক্তার consultation-এর সময় labs অর্ডার করেন · **Outcome:** EMR-এ certified report + রোগীকে SMS/email।

1. [PCARE](PCARE.md) consultation-এ ডাক্তার CBC + Lipid অর্ডার করেন → অর্ডার `/LIS/LabOrder` Phlebotomy tab-এ নামে।
2. Phlebotomist MRN এন্টার করেন → system প্রয়োজনীয় tube দেখায় (CBC-এর জন্য Purple EDTA, Lipid-এর জন্য Red SST) → দুটি barcode প্রিন্ট করে।
3. রোগীর পরিচয় যাচাই (name + DOB); draw নেওয়া হয়; tube লেবেল করা হয়; **Send to Lab**।
4. Sample reception-এ, tech barcode স্ক্যান করেন → **Accept** (বা hemolyzed ইত্যাদি হলে reason সহ reject)।
5. Analyser চলে; HL7 result `/LIS/LabOrder` Awaiting Review-তে পুশ করে।
6. Reviewer (সিনিয়র tech) values + QC চেক করেন; delta check পাস → **Forward to Certify**।
7. Awaiting Certification-এ Pathologist → সাইন করেন → PDF জেনারেট হয় → [PCARE](PCARE.md)-তে EMR push + SMS + email।

### Journey B — ED থেকে STAT Microbiology Culture

**Actors:** ED Doctor → Micro Tech · **Trigger:** ED-তে septic রোগী · **Outcome:** Preliminary gram stain + দীর্ঘায়িত culture workflow।

1. [EMERG](EMERG.md) `/EMERG/EdOrders` থেকে STAT flag সহ order → phlebotomy queue-এর শীর্ষে।
2. Blood culture bottles প্রিন্ট হয়; antibiotics-এর আগে draw নেওয়া হয়; STAT হিসেবে micro bench-এ পাঠানো হয়।
3. Gram stain result (preliminary) ২ ঘণ্টার মধ্যে রিপোর্ট — organisms দৃশ্যমান হলে critical finding → ED ডাক্তারকে কল করে।
4. Incubator-এ culture সেট আপ; প্রতি ২৪ ঘণ্টায় আপডেটেড growth / no growth সহ পুনরায় এন্টার।
5. ৪৮-৭২ ঘণ্টা পর organism ID + antibiotic sensitivity (`/LIS/Antibiotics` panel ব্যবহার করে) সহ চূড়ান্ত রিপোর্ট।
6. Positive culture IPC team-কে infection-control alert ট্রিগার করে।

### Journey C — Home Sample Collection

**Actors:** Field Phlebotomist · **Trigger:** রোগী home collection বুক করেন · **Outcome:** cold chain-এ sample ল্যাবে পৌঁছায়।

1. Home-collection worklist আজকের pickup দেখায় address, window, tests সহ।
2. রোগীর বাড়িতে Phlebotomist sample draw করেন, pre-printed barcode দিয়ে লেবেল করেন; cold box।
3. ল্যাবে ফিরে, reception-এ sample স্ক্যান-ইন হয়; chain of custody সংরক্ষিত থাকে।
4. স্ট্যান্ডার্ড processing চলতে থাকে।

### Journey D — Sample Rejection + Recollection

**Actors:** Reception Tech → Phlebotomist · **Trigger:** reception-এ hemolyzed sample · **Outcome:** Recollect বা cancel।

1. Sample reception-এ tech barcode স্ক্যান করেন → sample hemolyzed → **Reject** ক্লিক করেন → reason বাছাই করেন।
2. অর্ডারকারী ডাক্তার ([PCARE](PCARE.md) notifications-এর মাধ্যমে) + phlebotomy team-কে auto-notify করে।
3. Phlebotomy রোগীকে পুনরায় ডাকে (বা ওয়ার্ডে যায়); fresh draw; নতুন barcode প্রিন্ট।
4. মূল sample rejected মার্ক করা হয়; audit trail উভয় ইভেন্ট সংরক্ষণ করে।

### Journey E — Critical Value Alert

**Actors:** Tech → Doctor + Nurse · **Trigger:** Potassium 7.2 mmol/L · **Outcome:** তাৎক্ষণিক এসকেলেশন; acknowledgement রেজিস্টার্ড।

1. `/LIS/LabOrder`-এ entry-তে result স্বয়ংক্রিয়ভাবে HH (High-High) flag করে।
2. System alert ট্রিগার করে — অর্ডারকারী ডাক্তার + ward nurse-কে একই সাথে popup।
3. ডাক্তার alert acknowledge না করা পর্যন্ত tech certify করতে পারে না।
4. ডাক্তার clinical action note সহ acknowledge করেন; ISO 15189 audit-এর জন্য chain of evidence সংরক্ষিত থাকে।

### Journey F — QC Failure রিলিজ ব্লক করে

**Actors:** Bench Tech → QC Officer · **Trigger:** দৈনিক QC run-এ Westgard rule 1-3s চালু হয় · **Outcome:** QC সমাধান না হওয়া পর্যন্ত সেই analyte-এর সব result ব্লকড।

1. সকালের QC run Glucose-এ Westgard 1-3s লঙ্ঘন করে।
2. `/LIS/ControlProfile` Glucose result release ব্লক করে।
3. Tech তদন্ত করেন (calibration, reagent lot, sample) → QC পুনরায় চালান → পাস করে।
4. Queue রিলিজ হয়; result review → certification-এর মধ্য দিয়ে প্রবাহিত হয়।
5. ইভেন্ট লগ করা হয়; root cause ডকুমেন্ট করা হয়।

### Journey G — Reflex Test (abnormal TSH)

**Actors:** Tech · **Trigger:** TSH result range-এর বাইরে · **Outcome:** একই sample-এ T3/T4 auto-ordered।

1. `/LIS/ReflexTestConfigurator`-এ reflex rule কনফিগার করা — TSH > 4.5 বা < 0.3 → T3 + T4 অর্ডার।
2. Abnormal TSH result entry-তে rule ট্রিগার করে → একই sample-এ নতুন order auto-created (পর্যাপ্ত volume থাকলে)।
3. রোগী + অর্ডারকারী ডাক্তারকে যোগ করা test সম্পর্কে notify করা হয়।
4. সব সম্পন্ন হলে combined thyroid panel ডেলিভার করা হয়।

### Journey H — Histopathology (OR specimen)

**Actors:** OT Scrub Nurse → Histopath Tech → Pathologist · **Trigger:** [OTM](OTM.md) specimen পাঠানো হয়েছে · **Outcome:** ৫-৭ দিনে histopath report (বা STAT frozen ২০ মিনিটে)।

1. [OTM](OTM.md) `/OTM/SpecimenTracking` chain-of-custody স্ক্যানের মাধ্যমে specimen আসে।
2. Tech receipt লগ করেন; gross description এবং embedding queued।
3. `/LIS/Staining` master ব্যবহার করে slides stained; চূড়ান্ত রিপোর্টে SNOMED coding।
4. Pathologist slides রিভিউ করেন; SNOMED code সহ রিপোর্ট লেখেন।
5. রিপোর্ট certified; EMR push; surgeon-কে notify।

---

## 7. সম্পর্কিত মডিউল

- [PCARE](PCARE.md) — orders in, results out।
- [EMERG](EMERG.md) — STAT orders।
- [OTM](OTM.md) — specimens in, histopath + frozen sections।
- [PAMS](PAMS.md) — admission labs।
- [ACARE](ACARE.md) — service master + billing lines।
- [SCM](SCM.md) / [IMS](IMS.md) — reagent stock।

---

## 8. রেফারেন্স ডকুমেন্ট

- Feature list: [HMS.Web/docs/all/LIS_Feature_List.md](../../HMS.Web/docs/all/LIS_Feature_List.md)
- Task list: [HMS.Web/docs/all/LIS_Task_List.md](../../HMS.Web/docs/all/LIS_Task_List.md)
- Prototype: [HMS.Web/docs/all/LIS_Prototype.html](../../HMS.Web/docs/all/LIS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#lis--laboratory-information-system)
