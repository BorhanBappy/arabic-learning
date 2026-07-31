# PAMS ও EMERG — `.md` ডিজাইন স্পেক বনাম আসল UI (Conflict/Gap ডকুমেন্টেশন)

> এই ডকুমেন্টে PAMS আর EMERG মডিউলের **ডিজাইন `.md` ফাইল** (`docs/modules/PAMS.md`, `docs/modules/EMERG.md`) আর **আসলে যে UI বানানো হয়েছে** (`HMS.Web/Areas/*/Views/`, `Controllers/`) — এই দুটোর মধ্যে ফিচার ধরে ধরে কী কী **conflict/অমিল** আছে সেটা লেখা আছে।
>
> চারটা ক্যাটাগরি:
> - **A — `.md`-তে আছে, UI-তে নাই** (plan করা হয়েছিল কিন্তু বানানো হয়নি)
> - **B — UI-তে আছে, `.md`-তে নাই** (বানানো হয়েছে কিন্তু ডকে লেখা নাই / undocumented)
> - **C — দুটোই আছে কিন্তু UI আলাদা** (`.md`-তে এক রকম বলা, আসল UI অন্য রকম)
> - **D — মিলে গেছে** (`.md` আর UI একই)

---

# ১. PAMS — Patient Admission Management

**স্পেক:** `docs/modules/PAMS.md` · **এরিয়া:** `HMS.Web/Areas/PAMS/`

মোট মেনু রুট স্পেকে: **২২টা**। আসল controller+view সহ বানানো: **২১টা**। পুরো missing: **১টা** (BedDefinition)।

## A — `.md`-তে আছে, UI-তে নাই (missing)

| ফিচার | রুট | কী গ্যাপ |
|-------|-----|----------|
| **Bed Definition** | `/PAMS/BedDefinition` | কোনো `BedDefinitionController` বা `Views/BedDefinition/` **নাই**। মেনুর এই রুটটা পুরোপুরি ডেড — শুধু অন্য ভিউতে টেক্সট হিসেবে নাম আছে। |
| **Wristband প্রিন্ট (৩ কপি)** | `/PAMS/RegisterPatient` | স্পেকে ৩ কপি wristband প্রিন্টের কথা। আসল UI-তে শুধু "Wristband Copies" নাম্বার ইনপুট (default **১**) — কোনো প্রিন্ট action/আউটপুট নাই। |
| **Waiting-List auto-promote engine** | `/PAMS/WaitingList` | স্পেকে: বেড খালি হলে auto-promote + এক-ক্লিক **Allocate** + ৩০-মিনিট reservation। আসল UI শুধু manual priority queue, একমাত্র row-action **Cancel**। |
| **Code Stretch activation** | `/PAMS/EmergencyAdmissions` | স্পেকে: ED hold threshold পার হলে Code Stretch ট্রিগার। UI-তে এমন কোনো control/indicator নাই। |
| **WhatsApp orientation handout** | `/PAMS/PatientOrientation` | স্পেকে: ১১-টপিকের handout রোগীর WhatsApp-এ পাঠানো। UI-তে শুধু Save Progress / Mark Complete — handout/WhatsApp নাই। |
| **Cross-module handoff status tile** | `/PAMS/ActiveAdmission` | স্পেকে: downstream মডিউল dependency ট্র্যাক করার tile। UI-তে action বাটন আছে কিন্তু আলাদা handoff-status tile নাই। |

## B — UI-তে আছে, `.md`-তে নাই (extra / undocumented)

স্পেকের মেনুতে নাই এমন live controller+view:

| ফিচার | রুট | কী করে |
|-------|-----|--------|
| **Admission Lab Order** | `/PAMS/AdmissionLabOrder/Add`, `/Print` | admission-এর জন্য lab order + print |
| **Admission Vitals** | `/PAMS/AdmissionVitals` | নার্সের daily vitals (BP/pulse/temp/SpO2) |
| **Doctor Round** | `/PAMS/DoctorRound` | consultant round progress note |
| **Consultations** | `/PAMS/Consultations` | inter-department consultation request |
| **Medicine Administration** | `/PAMS/MedicineAdministration` | MAR — dose given/skip logging |
| **Invoice** | `/PAMS/Invoice`, `/Print` | admission invoice দেখা/প্রিন্ট |
| **Seed Pams** | `/PAMS/SeedPams` | dev-only sample-data seeder |

অতিরিক্ত sub-page (documented রুটের নিচে, কিন্তু স্পেকে নাই):
- `/PAMS/PatientAdmissionRequest/AdmissionList`, `/Add`, `/Edit`, `/Details`
- `/PAMS/Drug/AdministrationList`, `/Drug/PharmacyOrders`
- `/PAMS/CurrentInpatients/DischargeSummary`
- `Views/Shared/_AdmissionPicker`, `_PamsStageNav`, `_PamsTaskPanel` — পুরো stage-nav/task-panel framework (আসল workflow এইটা চালায়, অথচ `.md`-তে একেবারেই নাই)

## C — দুটোই আছে, UI আলাদা (mismatch)

| ফিচার | রুট | `.md` যা বলেছে | আসলে যা আছে |
|-------|-----|----------------|-------------|
| **Planned Admissions** | `/PAMS/PlannedAdmissions` | department-wise **week-grid**, capacity over-run flag | ৪ KPI কার্ড + "Bed Capacity by Category" strip + সাধারণ filterable **table** (Accept/Reject)। কোনো week-grid/calendar নাই |
| **Admission Checklist** | `/PAMS/AdmissionChecklist` | **৮-stage stepper** — Items Verified + Clinical Gates ক্লিয়ার হলে bed move | **Ward Reserve → Bed Assign** ২-step allocation + auto-match bed suggestion + generic "X/Y items" progress bar। ৮টা named stage নাই |
| **Risk Predictor** | `/PAMS/RiskPredictor` | clinical risk scoring (fall risk, VTE, pressure injury) | generic **master-data CRUD** (Name + Description)। কোনো scoring scale নাই |
| **Reports** | `/PAMS/PamsReports` | **১০টা** report (Daily Admissions, ED-to-Floor TAT, Deposit Collection, Cancellation Analysis…) | ৭ summary কার্ড + **৪ tab** (Daily Census, Admission Summary, Discharge Summary, Bed Occupancy)। TAT ও Cancellation Analysis নাই, সংখ্যা ≠ ১০ |
| **Emergency Admissions** | `/PAMS/EmergencyAdmissions` | ED hold time + Code Stretch সহ expedited pipeline | ৪ KPI কার্ড + Accept table (ED Arrival ও Admit Time দেখায়)। computed hold-time metric নাই, Code Stretch নাই |
| **Pre-Admission Workup** | `/PAMS/PreAdmissionWorkup` | **দুই parallel checklist** — Pre-Op Investigations **এবং** Documentation & Clearance | শুধু investigation/lab-ordering workflow। "Documentation & Clearance" track নাই |
| **Active Admission** | `/PAMS/ActiveAdmission` | snapshot + financial summary + handoff status | অনেক **বেশি রিচ** inpatient console (vitals, investigation, consultation, MAR, shift-bed modal, invoice, discharge)। handoff-status tile শুধু নাই — বাকিটা স্পেকের চেয়ে বেশি |
| **Dashboard** | `/PAMS/PamsDashboard` | ৬ KPI | ৭ stat card + journey tile + pipeline table + ward-occupancy + alerts। core KPI আছে, তবে স্পেকের চেয়ে বড় (minor) |

## D — মিলে গেছে (match)

Financial Clearance · Admission Requests · Waiting List (page মিলেছে, শুধু auto-promote engine নাই — A দেখুন) · Cost Estimation · Current Inpatients · Cancellations · Patient Orientation (WhatsApp handout বাদে) · Master data: Admission Type, Nursing Care Plan, Drug, Referral Hospital, Sterilization।

---

# ২. EMERG — Emergency Department

**স্পেক:** `docs/modules/EMERG.md` · **এরিয়া:** `HMS.Web/Areas/EMERG/`

স্পেকের **১৭টা** মেনু রুটের প্রতিটার জন্য real controller+view আছে — তাই কোনো পেজ পুরোপুরি "not built" না। মূল divergence হলো: (১) কোডে ৫+টা বড় undocumented পেজ আছে যেগুলো আসল daily ER workflow চালায়, (২) স্পেকের `EdOrders` পেজ off-menu হয়ে DoctorConsultation দিয়ে replace হয়েছে, (৩) Census আর Reports স্পেকের চেয়ে হালকা।

> ⚠️ স্পেকের header-এ লেখা "🟡 ~20% — stub controllers" — এটা **পুরনো/stale**; আসল কোড এর চেয়ে অনেক বেশি বানানো।

## A — `.md`-তে আছে, UI-তে নাই / সরানো হয়েছে (missing)

| ফিচার | রুট | কী গ্যাপ |
|-------|-----|----------|
| **ED Orders & Treatment (menu থেকে)** | `/EMERG/EdOrders` | Controller+view **আছে**, কিন্তু live navigation menu-তে seed করা **নাই** (`RbacDataSeederService.cs`)। মেনুতে এর জায়গায় `DoctorConsultation` (order 08)। স্পেকের headline "Clinical Care" পেজটা sidebar থেকে orphan |
| **Census "TV Display Mode"** | `/EMERG/EmergencyCensus` | স্পেকে আলাদা TV Display Mode; view-তে এমন mode নাই (শুধু Live Bay Map + ESI Distribution chart) |
| **Order Sets = এক-ক্লিক bundled orders** | `/EMERG/EdOrders` | স্পেকে Sepsis/Chest Pain/Stroke এক ক্লিকে bundled lab/imaging/med। আসলে শুধু "Order Set/Priority" dropdown tag একটা manual order-এ — auto-bundle নাই |
| **Code Blue Run Sheet `/:id` রুট** | `/EMERG/CodeBlue/:id` | স্পেকে per-id run-sheet URL; আসলে `Index?arrivalId=` + Activate/AddEvent/Close POST — `/:id` রুট নাই |
| **MCI de-activation `/Close` রুট** | `/EMERG/MassCasualty/Close` | স্পেকে `/Close`; আসলে `StandDown` POST — `/Close` নাই |
| **কিছু named Report** | `/EMERG/EmergencyReports` | স্পেকে ১২ report (Door-to-Doc, Code Blue Log, STEMI D2B, LWBS, 72-hr Return…)। আসলে ~৬ KPI tile; Door-to-Doc / Code Blue Log নাই, "72-hr Return" unwired placeholder |

## B — UI-তে আছে, `.md`-তে নাই (extra / undocumented)

live, menued controller+view যা `.md`-তে একেবারেই নাই:

| ফিচার | রুট | কী করে |
|-------|-----|--------|
| **Doctor Consultation** | `/EMERG/DoctorConsultation` | two-face doctor পেজ (note + store item + emergency test + lab order + prescription, one Save)। **আসল clinical-care পেজ** — EdOrders কে replace করেছে |
| **Initial Treatment** | `/EMERG/InitialTreatment` | নার্স first-contact: vitals/ESI, store-item cart, bed assign, routing + **Quick Entry** (register+triage one save) + roster থেকে room auto-select |
| **Emergency Invoice** | `/EMERG/EmergencyInvoice` | per-arrival ER draft invoice; manual/service line + Finalize → ACARE payment |
| **Emergency Store** | `/EMERG/EmergencyStore` | ER consumable master + stock (MedicalService থেকে add, stock adjust) |
| **Seed Emergency** | `/EMERG/SeedEmergency` | demo data seed button |
| **Patient Arrival Slip** | `/EMERG/PatientArrival/Slip` | printable arrival slip — MR# + QR |
| **Unknown Casualty quick-register** | `PatientArrival/RegisterUnknownCasualty` | MCI tag, alias, QR wristband |
| **ED Discharge Summary (print)** | `/EMERG/EdDisposition/DischargeSummary` | printable discharge doc |
| **Emergency Patient Add/Edit/Details** | `EmergencyPatient/Add,Edit,Details` | স্পেকে শুধু read-list বলা ছিল |
| **Ambulance live GPS/map** | `Ambulance/UpdateLocation`, `ActiveMapData` | GPS feed + lifecycle (OnScene/Transporting/EdArrived/AtBase) + modal — স্পেকের "৪-vehicle dispatcher"-এর চেয়ে বেশি |

## C — দুটোই আছে, UI আলাদা (mismatch)

| ফিচার | রুট | `.md` যা বলেছে | আসলে যা আছে |
|-------|-----|----------------|-------------|
| **Census Board** | `/EMERG/EmergencyCensus` | Resus/Acute/Fast Track/Observation zone-wise bay map + TV Display Mode | Live Bay Map + ESI Distribution pie (নির্দিষ্ট date-এর)। ৪টা named zone fixed column না, TV mode নাই |
| **Reports** | `/EMERG/EmergencyReports` | ১২টা আলাদা named report (exportable) | ~৬ KPI tile-এর একটা analytics পেজ (summary strip), ১২ report না; কিছু missing/unwired |
| **Bay Assignment** | `/EMERG/BayAssignment` | ESI+zone দিয়ে auto-suggest + আলাদা **Notify Team** পেজ | ER bed = WBM RoomUnit (bay-master CRUD সরানো)। resus → CodeBlue-তে যায়, আলাদা Notify Team পেজ নাই |
| **ED Orders** | `/EMERG/EdOrders` | live Clinical-Care menu পেজ | পেজ আছে কিন্তু off-menu; আসল workflow undocumented DoctorConsultation পেজে (order ওখানে হয়) |

## D — মিলে গেছে (match)

ED Dashboard · Waiting Room · Patient Arrival · Emergency Patient list · Triage Assessment · Triage Category master · Re-assessment · ED Disposition · Admit to IPD · Code Blue/Trauma · Ambulance Dispatch (স্পেকের চেয়ে রিচ) · Mass Casualty · Reports (page আছে, content আলাদা — C দেখুন)।

---

# ৩. সবচেয়ে বড় conflict — এক নজরে

**PAMS:**
1. **BedDefinition** — ডেড রুট (controller/view কিছুই নাই)।
2. **Admission Checklist** — allocation flow ≠ স্পেকের ৮-stage stepper।
3. **Risk Predictor** — generic CRUD ≠ clinical risk scoring।
4. **PamsReports** — ৪ tab ≠ স্পেকের ১০ named report।
5. বানানো মডিউল স্পেকের চেয়ে **অনেক বেশি capable** (MAR, vitals, rounds, consultation, invoice) — কিন্তু `.md`-তে documented না।

**EMERG:**
1. **DoctorConsultation / InitialTreatment / EmergencyInvoice / EmergencyStore** — আসল daily ER workflow, অথচ `.md`-তে নাই।
2. **EdOrders** — স্পেকের headline পেজ, কিন্তু menu থেকে বাদ, DoctorConsultation দিয়ে replace।
3. **Census** (TV mode/named zone নাই) আর **Reports** (KPI strip vs ১২ report) — স্পেকের চেয়ে হালকা।

**মূল প্যাটার্ন (দুই মডিউলেই একই):** `.md` ফাইলগুলো **পুরনো ডিজাইন-স্পেক** — এরপর UI অনেক এগিয়ে গেছে। তাই বেশিরভাগ conflict হলো (ক) `.md`-তে থাকা কিছু ধারণা (week-grid, stepper, scoring, ১০-১২ report) হুবহু বানানো হয়নি, আর (খ) বাস্তবে দরকারি অনেক পেজ (invoice, store, MAR, consultation) বানানো হয়েছে কিন্তু `.md` আপডেট হয়নি।

---

*তৈরি: 2026-07-24 · সোর্স: `docs/modules/PAMS.md`, `docs/modules/EMERG.md` + `HMS.Web/Areas/PAMS`, `HMS.Web/Areas/EMERG`*
