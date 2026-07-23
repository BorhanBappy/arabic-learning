# HMS — Manager Walkthrough Guide 🏥

> **এটা কী:** Manager কে সামনে বসিয়ে **৪টা module** (Patient Admission, OT Management, Day Care, HRM) UI দিয়ে দিয়ে বোঝানোর script।
> **কীভাবে use করব:** কোনো code/technical নাম নাই — শুধু **feature নাম → এই feature কী করে → কী কী input field পূরণ করতে হয় → কেন এই step-টা আগে**। এই order-এ screen দেখালে flow natural লাগবে।
>
> **Legend:** ✅ = full working (save হয়) · 🟡 = কাজ করে কিন্তু এক জায়গায় incomplete · ⚪ = design-only (শুধু দেখানোর জন্য, save হয় না — **demo-তে খুলবেন না**)

---

## ০. আগে কী বোঝাবো — Priority ⭐

Manager কে একসাথে সব দেখাবেন না। **এই গল্পটা আগে বলুন:**

> *"আমাদের software-এ একজন patient hospital-এ ঢোকা থেকে বের হওয়া পর্যন্ত পুরো journey follow করে। ৪টা বড় flow — **Admission** (ভর্তি), **OT** (operation), **Day Care** (এক দিনের treatment), আর **HRM** (staff management)। প্রত্যেক flow-এ clear step-by-step, আর প্রত্যেকে একটা **gate** — টাকা বা clearance না হলে সামনের step-এ যাওয়া যাবে না। এই gate manual না, software force করে।"*

**এই ৩ point আগে highlight করুন (এগুলাই impress করে):**

| # | Point | কেন important |
|---|-------|----------------|
| ১ | **এক patient = এক bill** | Admission → OT → discharge, সব charge একটা running bill-এ জমা। Double entry নাই। |
| ২ | **Hard gate** | Deposit না দিলে bed নাই; bill clear না হলে discharge নাই; safety checklist না হলে surgery start নাই। |
| ৩ | **সব connected** | Bed, lab, surgery charge — এক module থেকে আরেক module-এ automatic যায়। |

**Demo order:** `Admission → Day Care → OT → HRM`
(Admission হলো main গল্প, Day Care ছোট-সহজ, OT সবচেয়ে impressive gate, HRM back-office তাই শেষে।)

---

# ১️⃣ Patient Admission — রোগী ভর্তি

**এক লাইন:** রোগী ভর্তির **request** থেকে **deposit → bed → daily care → discharge** — পুরো inpatient journey। আমাদের **সবচেয়ে complete** module।

**Journey order:**
`Request → Triage → Accept+Bed category → Workup/Lab → Cost Estimate → Deposit 💰 → Register → Bed assign 🛏️ → Orientation → Daily Care → Discharge 💰`

---

### ১. Admission Request (সদর দরজা) ✅
রোগী ভর্তির প্রথম entry — এখান থেকে ছাড়া কিছুই শুরু হয় না।
**Input field:** Patient (search বা নতুন তৈরি) · Source · Admitting Doctor · Admission Type · **Bed Type** · Stay length · Priority · Probable Diagnosis · **Advance Amount** · Reason · Diet।
**কেন আগে:** রোগী আসে → আগে request log, তারপরই system-এ "exist" করে।

### ২. Triage Inbox ✅
সব request-এর inbox, officer **Accept / Reject** করে।
**Input field:** Accept বা Reject + reason।

### ৩. Planned Admissions ⭐ ✅
Week-view grid + কোন bed-category-তে কত capacity। **এখানে Accept করলেই আসল admission তৈরি + bill open হয়।**
**Input field:** status/search filter · **Accept / Reject**।
**বলুন:** *"Accept চাপলে দুই জিনিস একসাথে — admission record + bill খুলে যায়।"*
**পাশের door:** Emergency Admissions (ER থেকে আসা রোগী, ER bill সহ) · Waiting List (bed নাই? free হলে allocate)।

### ৪. Pre-Admission Workup 🟡
ভর্তির আগে lab + clearance।
**Input field:** Investigation type · ordering doctor · notes → Order lab · Submit result।
**🟡 Gap:** রোগীর journey type set না থাকলে smart lab-panel কাজ করে না, সব lab দেখায়।

### ৫. Cost Estimation ✅
Itemized খরচ — bed × দিন + doctor fee + lab + other।
**Input field:** Bed · Days · Doctor Fee · Lab tests · Other charges + note → Calculate / Save।

### ৬. Financial Clearance 💰 GATE ✅
Deposit / insurance নেন। **এই gate না পেরোলে bed-এ যাওয়া যাবে না।**
**Input field:** Amount · Mode (Cash/Card/bKash/transfer) · Insurance amount → Capture।
**বলুন:** *"এই আমাদের প্রথম hard gate — টাকা না দিলে আগানো যাবে না।"*

### ৭. Register Patient ✅
ভর্তির দিন identity verify + wristband print।
**Input field:** Patient search / নতুন তৈরি (name, mobile, gender, DOB, emergency contact) → Submit (identity verified, wristband, photo, companion)।

### ৮. Admission Checklist + Bed Assign 🛏️ GATE ✅
8-stage checklist + **2-step bed** — officer আগে **ward reserve**, তারপর nurse **bed pick**।
**Input field:** Ward (reserve) → Room/Bed (assign) → প্রত্যেক item mark cleared।
**বলুন:** *"Bed এখানেই occupy হয়; bed-status একমাত্র এক জায়গা থেকে control হয় — দুই জায়গায় লিখি না।"*

### ৯. Patient Orientation ✅
রোগীকে hospital rule/meal/rounds বোঝানো হয়েছে কিনা।
**Input field:** Areas covered (multi-select) · Patient acknowledged · Notes → Mark complete।

### ১০. Active Admission (main hub) ✅ (১ tab 🟡)
Live admission-এর সব — bed, financial, vitals, medicine, consult, lab এক জায়গায়। Bed shift-ও এখান থেকে।
**Input field:** Shift Bed (নতুন bed)।
**🟡 Note:** এই page-এর **Lab tab-টা এখনো dummy** (random data) — lab module merge হলেই real আসবে। বাকি সব real।

### ১১–১৫. Daily Care (ভর্তি চলাকালীন) ✅
| Feature | কী input field |
|---------|----------------|
| **Vitals** (বার বার) | BP · Pulse · RR · Temp · SpO2 · Pain · GCS · Notes |
| **Doctor Round** | Doctor · Round type · DateTime · Findings · Progress · Next plan + Medicine লিখে দেয় |
| **Medicine Administration** | Ward+date filter · Actual dose · Route · Skipped reason |
| **Consultation** | Consulting doctor · Specialty · Urgency · Reason |
| **Lab Order** | Test picker (multi) · Collection mode |

### ১৬. Discharge 💰 GATE ✅
Live census + discharge। **Bill `Paid` না হলে discharge block।**
**Input field:** Transfer · Refer (to + reason) · Mark Fit for Discharge · Discharge (reason) · Summary print।
**বলুন:** *"Bill clear না হলে software discharge দেয় না — automatic cashier-এ নিয়ে যায়।"*
**Alt exit:** Cancellation (no-show/clinical/financial reason + bed release + refund)।

### ১৭. Reports 🟡
**Input field:** From/To date → census, source mix, ward admits, bed occupancy।
**🟡 Gap:** "against-medical-advice" count এখনো ০ (field নাই)।

### ⚠️ Admission-এ কী কাজ করে না / কেন
| Feature | Status | কেন |
|---------|--------|------|
| Drug list page | ⚪ Dummy | Hardcoded list; save হয় না। আসল medicine Doctor Round + Medicine Admin-এ। |
| Nursing Care Plan page | ⚪ Dummy | Static list, save হয় না। |
| Sterilization page | ⚪ Dummy | Static list, save হয় না। |
| Risk Predictor — Edit | 🟡 | List+Add কাজ করে, কিন্তু **Edit save হয় না** (শুধু toast)। |
| Active Admission → Lab tab | 🟡 | Random dummy data; lab module merge pending। |

---

# ২️⃣ OT Management — Operation Theatre

**এক লাইন:** Surgery-র **request → accept → schedule → pre-op checklist → WHO safety checklist → live surgery → recovery → pain round**। Star feature = **WHO checklist gate** (checklist না হলে surgery start-ই হবে না)। দুইটা door — **elective** আর **emergency**।

**Journey order:**
`Request → Acceptance (theatre+surgeon) → Schedule → Case Booking → Team → Anesthesia Clearance → Pre-Op Checklist 🚦 → WHO Checklist 🚦 (start→complete→bill) → PACU Recovery → Pain Round`

---

### ১. OT Request ✅
Surgery-র create surface (elective door)। এই row-টাই case-hub।
**Input field:** Patient (search → MRN lock, বা নতুন patient) · Requested By · Department · Requested Date · **Procedure** (fee সহ) · Surgeon (optional) · Scheduled From/To · Surgery Status · Pre-Anesthesia Clearance Status · Financial Clearance Status।

### ২. OT Acceptance 🚦 (elective gate) ✅
Coordinator Pending request দেখে **Accept** (theatre+slot+surgeon) বা **Reject**।
**Input field:** Theatre · Surgeon (on-duty flag) · Start/End time · date filter।
**বলুন:** *"Theatre বা surgeon ওই সময় booked থাকলে Accept block — double-booking impossible।"*
**Emergency:** auto-accept, এই gate skip।

### ৩. OT Schedule ✅
Theatre-র day board (OT-1/OT-2), accepted case slot-এ বসান।
**Input field:** case · theatre · from · to · day।

### ৪. Case Booking ✅
Pre-flight cockpit — **8 check** + readiness %।
**Input field (confirm):** ৩টা manual checkbox — **kit reserved · blood arranged · implant in stock**। বাকি ৫টা auto।
**কেন manual:** store/blood-bank integration এখনো নাই, তাই হাতে tick।

### ৫. Assign Team ✅
**Input field:** Surgeon · Anaesthetist · OT/Scrub nurse।

### ৬. Anesthesia Clearance ✅
**Input field:** ASA Class · Mallampati · Technique · Allergies · Current Meds · Risk Note · Valid Until → **Mark as Cleared** (cockpit-এ green)।

### ৭. Pre-Op Checklist 🚦 GATE 1 ✅
Ward-side 18-item checklist।
**Input field:** প্রত্যেক item toggle (check)।
**বলুন:** *"এই checklist complete না হলে surgery start করা যাবে না।"*

### ৮. WHO Checklist 🚦 GATE 2 ⭐ ✅
WHO Surgical Safety — **Sign In / Time Out / Sign Out** (19 item)।
**Input field:** প্রত্যেক item toggle · **Start Surgery** button (PreOp + Sign-In + Time-Out সব না হলে block) · **Complete Surgery** button (Sign-Out না হলে block, আর **complete করলে procedure charge automatic bill-এ যায়**)।
**বলুন:** *"এই আমাদের main safety gate — একটা box বাকি থাকলেও surgery start হবে না। Complete করলে টাকা automatic bill-এ।"*

**Surgery চলাকালীন (order fixed না):** Live Case board · Anesthesia Record · Implant log · Specimen log।

### ৯. PACU Recovery ✅
**Input field:** Recovery In/Out time · 5 Aldrete score (Activity/Respiration/Circulation/Consciousness/O₂Sat — ≥9 = ready) · Notes · Add Charge (service + qty)। Per-hour recovery fee auto।

### ১০. Pain Round ✅
Post-op (acute) / OPD (chronic) pain round log।

### Cross-cutting ✅
Dashboard · Live board · Cancellations (slot free করে) · **OT Register report** (print) · Operative Note / Consent Bangla print।

### ⚠️ OT-এ কী কাজ করে না / কেন
| Feature | Status | কেন |
|---------|--------|------|
| Anesthesia auto-vitals | 🟡 | Machine feed নাই — **manual entry**। |
| Implant UDI / recall | 🟡 | BD-তে UDI recall feed নাই; lot/expiry হাতে। |
| Specimen LIS chain | 🟡 | শুধু dispatch log, chain-of-custody নাই। |
| WHO gate override (director) | ❌ | নাই — gate **absolute**, box না হলে pass করানো যাবে না। |
| Surgical Kits page | ⚪ Dummy | Hardcoded table, store integration নাই। |
| Dossier / Billing Policy master | ⚪ Dummy | Restart-এ চলে যায়। |
| Dashboard/Report গভীরতা | 🟡 | ১টা real report (OT Register) + basic KPI। |

> **Hero moment:** Pre-Op checklist না করে **WHO Start Surgery চাপুন → block হবে**। Live দেখালে gate-এর power বোঝা যায়।

---

# ৩️⃣ Day Care — এক দিনের Treatment

**এক লাইন:** Dialysis/chemo/endoscopy/infusion/minor procedure — ভর্তি ছাড়া **এক দিনের session**। ছোট but **full end-to-end**।

**Journey order:**
`Dashboard → Registration → Orders (workup→treatment→items→lab→recovery) → Billing 💰 → Discharge → Reports`

---

### ১. Dashboard ✅
নির্দিষ্ট date-এর live board — KPI, chair/bay occupancy, service-mix, আজকের schedule।
**Input field:** date picker + shortcut button।

### ২. Registration ✅
Session booking। Existing patient link বা নতুন patient auto-তৈরি। **একই chair/date/time booked থাকলে reject।**
**Input field:** Patient Name (English)\* · Name (Bangla) · MR# (auto) · Age · Gender · Contact · **Service Line**\* (Dialysis/Chemo/Endoscopy/Infusion/Minor) · Procedure detail · Session # · Cycle #/Total · Referring Doctor · **Date**\* · Time · **Chair/Bed** · Notes।

### ৩. Orders (session chart) ⭐ ✅
"Open" করলে full-screen chart, **৫ section:**
1. **Pre-Treatment Workup:** Weight · BP · Pulse · Temp · **Consent taken\*** · **Allergy checked\*** · NPO confirmed → (consent+allergy হলে সামনের step unlock)।
2. **Treatment Timeline** (বার বার add): Type (Vitals/Medication/Event/Note) · BP · Pulse · SpO2 · Temp · Note।
3. **Recovery & Discharge Gate:** Post Weight · **Aldrete (0–10)** · Stable Vitals count · Summary · PO tolerance · Escort confirmed · Instructions · **Discharge Doctor\*** · Adverse event flag।
4. **Items Used:** Item picker + Qty → store stock কমায় + bill line।
5. **Lab Tests:** Test picker → lab module-এ order যায়, result ফেরত আসে।
**Gate:** "Advance" button — consent missing বা Aldrete<9 হলে banner-এ reason।

### ৪. Store ✅
Consumable shelf — stock/restock, নতুন item, purchase requisition।
**Input field:** Add: Code\* · Name\* · Unit · Price · Reorder level · Restock: Qty · Procurement: Product\* · Qty\* · Remarks।

### ৫. Billing 💰 ✅
Per-session running bill + invoice list। Session charge auto আসে, store item Orders থেকে আসে।
**Input field:** service line (service, qty) · manual line (desc, price, qty) · Receive payment (amount) · date filter।
**Gate:** zero-due না হলে discharge unlock হয় না।

### ৬. Reports ✅
**Input field:** from/to → **৪ tab:** Daily Census · Service Line · Revenue · Discharge Time।

> **Demo-র আগে seed button চাপুন** (না হলে chair/session charge আসবে না)।

### ⚠️ Day Care-এ কী কাজ করে না / কেন
| Feature | Status | কেন |
|---------|--------|------|
| পুরানো "Design" preview page | ⚪ Dummy | পুরানো prototype, menu-তে নাই। **Demo করবেন না।** |
| Report গভীরতা | 🟡 | 12 report design ছিল, আসলে ৪ tab (বাকি data-point নাই)। |
| Insurance / TPA / refund | 🟡 | Live billing-এ নাই; পরে আসবে। |
| Service-line specific widget | 🟡 | Dialysis Kt/V, chemo 2-nurse — আলাদা UI নাই, সব same chart। |
| Store auto-restock | 🟡 | এখন শুধু Draft PR, auto-restock later। |

---

# ৪️⃣ HRM — Staff / Doctor Management

**এক লাইন:** Back-office — **employee directory/profile → onboarding → attendance → roster → leave → payroll → doctor fee → compliance/appraisal**। 20+ page real।

> **⚠️ সাবধান:** কিছু **পুরানো design-page** আছে যেগুলা দেখতে real কিন্তু save হয় না। Directory/Profile-এর জন্য **নতুন page** টা খুলবেন, পুরানো "Employee" বা পুরানো "Duty Roaster" page না। (নিচে ⚪ table-এ list।)

---

### ১. Dashboard ✅
6 live KPI: Active Workforce · Doctors · Nurses · Attendance Today · Leave Pending · License Expiring। Input নাই।

### ২. Employee Directory ✅
**Input field:** Tab (All/Doctors/Nurses/Allied/Admin/Inactive) · Search (name/Emp#/dept/designation)।

### ৩. Employee Profile ✅ (২ tab 🟡)
360° profile — Personal / Employment / Documents / Payroll / Honoraria / Appraisal tab।
**Input field:** employee select।
**🟡:** Payroll ও Appraisal tab এখনো placeholder (payroll run live হলে আসবে)।

### ৪. New Hire Onboarding ✅
**Input field:** Candidate Name\* · Designation · Joining Date · checkbox (HR task / IT access / Orientation / Docs verified) · Notes।

### ৫. Attendance 🟡
**Input field:** date · প্রত্যেক row-এ Status · In-Time · Out-Time · Late flag।
**🟡:** biometric auto-sync নাই — **হাতে type** করতে হয়।

### ৬. Duty Roster / Shift ✅
| Feature | কী input field |
|---------|----------------|
| **Duty Roster** (single) | Staff\* · Room · Bed · Ward · In-charge · Shift · Start Date\* · End Date · Notes |
| **Roster Planner** (bulk) | Week Start · Days (3/7/14/30) · Role · Shift · Ward · Rooms + **Lottery balance, Excel import/export, Publish** |
| **My Duty** (self) | days (read-only, প্রত্যেক staff নিজের duty দেখে) |
| **Shift master** | Name\* · Code\* · Start Time · End Time |

### ৭. Leave ✅
| Feature | কী input field |
|---------|----------------|
| **Leave Management** | Apply: Employee\* · Leave Type\* · From\* · To\* · Reason · Decide: approve/reject + note |
| **Leave Master** | Code · Name\* · Kind · Annual Days · Gender Restriction · Paid? · Approval? · Carry Forward |

### ৮. Payroll (serial: Structure → Run → Payslip → PF → TDS) ✅ (Run 🟡)
| Feature | কী input field |
|---------|----------------|
| **Salary Structure** | Employee\* · Effective Date · **Basic\*** · HRA · Medical · Conveyance · Other Allowance |
| **Payroll Run** | month · year → Create / Advance (10-step) |
| **Payslip** | run select (read-only) + BEFTN Ref |
| **PF & Gratuity** | Employee\* · As-of Date · PF Employee · PF Employer · PF Balance · Gratuity |
| **TDS & Tax** | Employee\* · Month · Year · Taxable Income · TDS Amount |
**বলুন:** *"Gross / PF (10%) / TDS (5%) / Net auto-compute হয়।"*

### ৯. Doctor Fee / Honoraria ✅
- **Doctor Fee:** Doctor\* · Service Type\* · Amount · **Doctor Share %** · Effective From/To।
- **Honoraria:** Doctor\* · Quarter · Year · Gross Share → Save / Mark Paid (auto TDS 10%)।

### ১০. Compliance / Appraisal / Reports
- **License Compliance** ✅: Employee\* · License Type\* (BMDC/BNMC/BMET) · License No · Issue/Expiry\* · Notes।
- **Appraisal** ✅: Employee\* · Cycle\* · Self Rating · Manager Rating · Final Rating · Outcome · Finalized?।
- **Reports** 🟡: KPI tile live, report list placeholder।

### ⚠️ HRM-এ কী কাজ করে না / কেন
| Feature | Status | কেন |
|---------|--------|------|
| Payroll bank file (BEFTN) + accounts posting | 🟡 | Compute (PF/TDS/Net) real, কিন্তু bank file & accounts journal follow-up work। |
| Payslip bank dispatch | 🟡 | Ref column আছে, আসল file/email পাঠায় না। |
| HRM Reports | 🟡 | KPI live, report generate/export future work। |
| Attendance biometric | 🟡 | Device feed নাই — manual grid। |
| License auto-block prescribe | 🟡 | এই page শুধু tracker; আসল block অন্য module-এ। |
| পুরানো "Employee" page | ⚪ Dummy | 6 fake employee static। আসল master = Directory/Profile। |
| পুরানো "Duty Roaster" page | ⚪ Dummy | Static in-memory। আসল = নতুন Duty Roster। |
| DoctorFee/LeaveMaster design-reference sub-page | ⚪ Dummy | Design preview, save হয় না। |

---

# ৫. Demo চালানোর সময় মনে রাখবেন 🎯

1. **আগে seed করুন** (Day Care, OT, Admission — প্রত্যেকে seed button আছে), না হলে খালি screen।
2. **Gate live দেখান** — আমাদের strongest point:
   - Admission: deposit না দিয়ে bed assign → block।
   - OT: PreOp checklist না করে WHO Start Surgery → block।
   - Day Care: consent না দিয়ে advance → banner-এ reason।
3. **⚪ Dummy page কখনো খুলবেন না** — manager real vs demo আলাদা করতে পারবে না, confusion হবে।
4. **🟡 gap সৎভাবে বলুন** — "next phase-এ আসছে" বলে present করুন (bank file, biometric, UDI recall, insurance) — এগুলো missing না, **roadmap-এ আছে**।
5. **Closing line:** *"প্রত্যেক module আলাদা না — patient এক বার ঢুকে, তার bill/bed/lab/surgery সব একটা thread-এ connected থাকে discharge পর্যন্ত।"*

---

### এক নজরে status
| Module | Real spine | বড় gap |
|--------|-----------|----------|
| **Admission** | ✅ Request→Discharge full | Drug/Nursing/Sterilization dummy; lab tab dummy |
| **OT** | ✅ Request→Recovery + WHO gate + billing | Auto-vitals/UDI/specimen manual; master-data stub |
| **Day Care** | ✅ Booking→Orders→Bill full | Insurance নাই; report 4/12; generic chart |
| **HRM** | ✅ 20+ page | Bank file/report/biometric pending; ২টা dummy page |
