# PAMS — Bangladesh Hospital Admission Journey (Client Demo Guide)

**Audience:** Hospital admin / floor manager / cashier / receptionist walking a client through HMS PAMS in a Bangladesh hospital context.

**Run-of-show:** 10–15 minutes, four end-to-end patient stories. Each story exercises one of the four admission journeys we just locked in code.

---

## Preparation (one-time, 60 seconds)

1. Login as `admin / HMSapp@12345`.
2. Open `/PAMS/SeedPams`. Click **17. Invoice + Lab Demo** (or **Seed Everything** to load the whole module in one shot).
3. Open `/PAMS/PamsDashboard`. You should see the new **Today's Admissions by Journey** strip with 4 tiles:
   - Direct Admission · Doctor Referral · Emergency · Pre-Planned (Elective)
4. Open `/PAMS/ActiveAdmission`. You should see the list of admitted patients with **journey badges** in each row.

If the journey tiles all read 0, run **Seed Everything** — it now sets `PatientAdmission.Journey` automatically based on each request's source.

---

## Story 1 — Direct Admission (Walk-in, no prior request)

**Bangladesh context:** A patient walks into the admission desk at Square Hospital, Dhaka, complaining of severe abdominal pain. No referral letter, no appointment. Reception decides to admit directly.

**Demo path:**

1. `/PAMS/PamsDashboard` → click the **Direct Admission** tile (grey, walking-person icon).
2. `/PAMS/RegisterPatient` → identity verify + wristband (3 copies — patient, file, bedside).
3. `/PAMS/FinancialClearance` → cashier captures BDT 5,000 deposit via **bKash**.
4. `/PAMS/AdmissionChecklist` → 8-stage stepper. Mark Items Verified + Clinical Gates clear.
5. `/PAMS/PatientOrientation` → 11-topic walkthrough (ward layout, meal times, visiting hours, fire exit).
6. `/PAMS/ActiveAdmission?admissionId=<guid>` → see journey badge "Direct" + invoice summary card.

**Talking point:** "Notice the journey badge stays attached to the patient through every screen — billing, nursing, doctor handoff. No paper file."

---

## Story 2 — Doctor Referral (OPD-driven admission)

**Bangladesh context:** A diabetic patient sees Dr. Rahman in OPD at Apollo (Evercare) for blurred vision. Dr. Rahman writes a referral to the Endocrinology IPD ward. The OPD desk pushes the referral into the admission inbox.

**Demo path:**

1. `/PAMS/PatientAdmissionRequest` → see the OPD-sourced row. Triage → Accept.
2. `/PAMS/PreAdmissionWorkup?admissionId=<guid>` → suggested-labs card shows **CBC, RBS, Urine R/E, Lipid Profile** (the Referral panel). Click **Order & Bill** on each.
3. Each click writes one `PatientInvestigation` (clinical) + one `PatientChargeLine` (financial) in **one transaction** — this is the key technical promise to the client.
4. `/PAMS/Invoice?admissionId=<guid>` → see those 4 lab lines grouped under "Lab" with totals in BDT.
5. `/PAMS/ActiveAdmission` → blue badge "DoctorReferral".

**Talking point:** "One click ordered the test and added the charge. No reconciliation between clinical and billing — they cannot drift apart."

---

## Story 3 — Emergency (ED → IPD pipeline)

**Bangladesh context:** Road traffic accident on Mirpur Road. Ambulance brings a patient to Labaid Emergency. After stabilization in the ED bay, the ED senior decides to admit to surgical ICU.

**Demo path:**

1. `/PAMS/EmergencyAdmissions` → see the pending EmergencyAdmit row.
2. Convert to admission (one click). Source = `ED` → Journey auto-set to **Emergency**.
3. `/PAMS/PreAdmissionWorkup` → suggested-labs card now shows the **Emergency panel**: CBC, Blood Sugar, Electrolytes, Creatinine, Cross-match, PT.
4. Click **Order & Bill** on all 6 — each one bills the admission.
5. `/PAMS/Invoice` → 6 lab lines, "Lab" subtotal visible.
6. `/PAMS/ActiveAdmission` → red badge "Emergency".
7. `/PAMS/AdmissionChecklist` → ED gates auto-marked done where possible.

**Talking point:** "ED → IPD handoff with billing already started before the patient even reaches the bed. Helps when 30% of admissions in Dhaka are unplanned."

---

## Story 4 — Pre-Planned / Elective (Scheduled surgery)

**Bangladesh context:** A 55-year-old gentleman booked for total knee replacement at United Hospital. Surgery date is 3 days from now. He's coming in for pre-op workup, financial clearance, and elective admission.

**Demo path:**

1. `/PAMS/PlannedAdmissions` → see the week-grid; click his row.
2. `/PAMS/PreAdmissionWorkup` → suggested-labs panel shows the **Elective panel**: CBC, LFT, RFT, ECG, Chest X-Ray, PT, PTT. Click **Order & Bill** on all 7.
3. `/PAMS/RiskPredictor` → fall risk + VTE prophylaxis captured.
4. `/PAMS/FinancialClearance` → cashier captures BDT 80,000 deposit + insurance pre-auth.
5. `/PAMS/AdmissionChecklist` → walk through 8 stages.
6. `/PAMS/PatientOrientation` → 11-topic checklist + WhatsApp handout sent.
7. `/PAMS/ActiveAdmission` → primary-blue badge "PrePlanned", **Invoice Summary** card showing Subtotal / Deposit / Balance.
8. Click **Open Full Invoice** → see all 7 lab lines + the deposit row + balance due.

**Talking point:** "The invoice is **append-only** — once a charge line is committed, it cannot be edited. Same audit guarantee as a paper bill book."

---

## Cross-cutting points to land with the client

| Client question | Answer |
|---|---|
| "Can I add my own admission types?" | Yes — `/PAMS/AdmissionType`. The 4 journeys are workflow-level and stable. |
| "Will it work without internet?" | The app is server-side; local intranet works. Cloud sync is module-config. |
| "How do I see how much money came in today?" | Dashboard top strip shows **Deposits Today** in BDT. |
| "What about VAT?" | Out of scope for this batch; will add tax rules when the ACC invoice module merges. |
| "Multi-currency?" | Out of scope. Flat BDT now. |
| "Can I edit a wrong charge?" | No — append-only. Reverse with a counter-line (next iteration). |

---

## What the seed data sets up

`SeedInvoiceLabDemoData` (button **17** on `/PAMS/SeedPams`) creates Bangladesh-flavoured lab charge lines per the four journey panels above. After running it, every demo admission has a realistic invoice ready for the cashier story.

`SeedPatientAdmissionData` (button **6**) was updated this iteration — it now reads `PatientAdmissionRequest.Source` ("OPD" / "ED" / "Elective" / "Direct" / etc.) and sets `PatientAdmission.Journey` automatically, so the dashboard tiles light up immediately.

---

## File map of what changed this batch

- `HMS.Common/Enums/EnumAdmissionJourney.cs` — new enum, 4 values
- `HMS.Entities/Areas/PCARE/PatientAdmission.cs` — `+ Journey` nullable column
- `HMS.Entities/Areas/PCARE/PatientInvestigation.cs` — `+ AdmissionId` nullable FK
- 2 migrations: `AddJourneyToPatientAdmission`, `AddAdmissionIdToPatientInvestigation`
- `HMS.Services/Areas/PAMS/PamsInvoiceService.cs` — new (transaction-safe AddLabTestChargeAsync, GetLinesAsync, GetTotalsAsync)
- `HMS.Web/Areas/PAMS/Controllers/InvoiceController.cs` — new (Index + Print)
- `HMS.Web/Areas/PAMS/Views/Invoice/Index.cshtml` + `Print.cshtml` — new
- Touched: `PreAdmissionWorkupController` (+OrderLabTest, +suggested labs), `PamsDashboardController` (4 journey tiles), `ActiveAdmissionController` (+invoice summary), corresponding views.
- `PamsSeedModel` — `+ SeedInvoiceLabDemoData`, `Journey` set in `SeedPatientAdmissionData`.

End of demo.
