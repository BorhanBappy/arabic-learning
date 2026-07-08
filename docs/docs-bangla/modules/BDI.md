# BDI — Biometric & Access Control

**Module code:** `BDI`
**Area folder:** [HMS.Web/Areas/BDI/](../../HMS.Web/Areas/BDI/)
**Sidebar group:** *Biometric & Access Control* · icon `fa fa-lock` · order `28`
**Status:** 🟡 ~15% — stub controller; device registry + live status prototype live

---

## 1. সংক্ষিপ্ত বিবরণ

BDI হলো **biometric device platform** — ১৮টি deployed device (fingerprint, face, RFID) যা staff + patient + visitor enrolment, access control (১৪টি zone rule), [HRM](HRM.md)-এ attendance feed, restricted-area audit (OT narcotic cabinet, blood bank vault, NICU), এবং critical-zone device ব্যর্থ হলে BCP invocation পরিচালনা করে। ISO 27001 ও PDPA অনুযায়ী ৭-বছরের audit retention সহ 24/7 operations।

প্রধান ব্যবহারকারী: **ITAdmin**। [HRM](HRM.md)-এর জন্য attendance-এর source of truth; [ACARE](ACARE.md) discharge verification-এর জন্য patient identity anchor।

---

## 2. Menu ও Submenu

```
Biometric & Access Control (BDI)
├── Dashboard                           → /BDI/BdiDashboard
├── Devices
│   └── Biometric Devices               → /BDI/BiometricDevices
├── Access Control
│   └── Access Points                   → /BDI/AccessPoints
├── Attendance & Shifts
│   ├── Attendance                      → /BDI/Attendance
│   └── Shift Management                → /BDI/ShiftManagement
└── Insights
    └── Reports                         → /BDI/BdiReports
```

### URL Reference

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/BDI/BdiDashboard` | Dashboard | KPIs — deployed devices, enrolled staff/patients, আজকের auth events, success rate, anomalies, visitor passes। Live event stream। |
| `/BDI/BiometricDevices` | Biometric Devices | ১৮টি device — model, vendor, location, IP, firmware, [AMS](AMS.md) asset tag। Health monitor + firmware rollout। |
| `/BDI/AccessPoints` | Access Points | ১৪টি access profile — zone × role × time window × modality × enforcing devices। Failed auth investigation queue। |
| `/BDI/Attendance` | Attendance | Enrollment + live event firehose; [HRM](HRM.md)-এর সাথে integration (22:00 daily sync)। |
| `/BDI/ShiftManagement` | Shift Management | access rules-এর সাথে সঙ্গতিপূর্ণ Shift schedules; restricted-area dual-auth configuration। |
| `/BDI/BdiReports` | Reports | ১৪টি report — Device Uptime, Auth Success Rate, Anomaly, Restricted Area, Visitor Pass Audit, HRM Sync, Firmware Compliance, SLA Performance। |

> Prototype ৭টি menu group কভার করে (Overview, Devices, Enrollment, Access Control, Integrations, Monitoring, Insights)। বর্তমান build-এ এগুলো উপরের ৬টি controller-এর tabs / sub-views।

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `bdi` | Module root |
| `bdi.device` | Device registry + live status |
| `bdi.attendance` | Attendance integration |
| `bdi.access` | Access rules + event log |

কোনো ডেডিকেটেড C# permission constant নেই।

---

## 4. অ্যাক্সেসসহ Roles

| Role | View | Add | Edit | Delete | মন্তব্য |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| ITAdmin | ✅ | ✅ | ✅ | ⛔ | **Primary** — device + access admin |
| HRManager | ✅ | ⛔ | ⛔ | ⛔ | Attendance data দেখা |

Slug pattern: `bdi`, `mc`, `ams`।

---

## 5. মূল বৈশিষ্ট্যসমূহ

- **১৮টি device** WebSocket push সহ real-time heartbeat (30s ping)।
- **Multi-modal enrolment** — Fingerprint + Face + RFID; প্রতি zone-এ quality thresholds।
- **3-type enrolment** — ৪৬৬ staff + ১,৬৭৬ patients + active visitor passes।
- **১৪টি access profile** — zone × role × time-window × modality।
- **Access Log firehose** — ~১৪.৮K events/day; ৭-বছরের FY-partitioned retention।
- **Failed Auth Investigation** — CCTV link + actions (Verify / Re-enrol / Lock / Flag)।
- **HRM Sync** — 22:00 daily push; attendance-এর জন্য BDI-ই source of truth।
- narcotic cabinet, blood bank vault-এর জন্য **Restricted-area dual-auth**।
- **Firmware Management** — pre-flight checks এবং rollback সহ planned rollouts।
- critical-zone device ব্যর্থতার জন্য **BCP Invocation**।

---

## 6. User Journeys (সম্পূর্ণ Workflow)

### Journey A — Staff Daily Attendance

**Actors:** Staff · **Trigger:** Shift start · **Outcome:** IN event রেকর্ড হলো; [HRM](HRM.md)-এ 22:00 sync।

1. Staff gate-এ biometric scan করে → `/BDI/Attendance` live firehose ক্যাপচার করে।
2. Rule engine validate করে — allowed zone + shift start time; access grant করে।
3. দিনভর, যেকোনো restricted-area access log-এ যোগ হয়।
4. 22:00 nightly push [HRM](HRM.md) `/HRM/Attendance`-এ → IN/OUT pairing + late/early flags।

### Journey B — Patient Self-Kiosk Enrolment (OPD)

**Actors:** Patient + Reception · **Trigger:** First visit · **Outcome:** Patient enrolled; HMS ID-এর সাথে linked।

1. Patient self-service kiosk-এ; NID + mobile OTP দিয়ে identity verified।
2. Fingerprint + face captured; quality check pass করে।
3. Enrolment [ACARE](ACARE.md) HMS ID-এর সাথে linked; 30s-এ সব ১৮টি device-এ syncs।
4. এরপর, patient discharge / pharmacy counter-এ authenticate করতে পারে।

### Journey C — Visitor Pass Issuance

**Actors:** Reception → Visitor · **Trigger:** IPD patient-এর জন্য visitor আসে · **Outcome:** zone restrictions সহ 24h pass।

1. Kiosk NID + photo + thumb ক্যাপচার করে; visit purpose + inpatient HMS ID।
2. Patient-এর ward rules অনুযায়ী allowed zones + time window সেট হয়।
3. Pass QR / RFID সহ print হয়; 24h-এ auto-expires।
4. প্রতিটি access scan logged; exit স্বয়ংক্রিয়ভাবে pass বাতিল করে।

### Journey D — Narcotic Cabinet Access (dual-auth)

**Actors:** Pharmacist + Witness · **Trigger:** Controlled drug প্রয়োজন · **Outcome:** dual-auth log সহ cabinet খোলে।

1. Pharmacist cabinet device-এ tap করে → witness-এর জন্য prompt।
2. Witness pharmacist 30s window-এর মধ্যে tap করে → উভয় biometrics verified।
3. Cabinet unlock হয়; উভয় ID সহ event logged।
4. DGDA requirement অনুযায়ী ৭-বছরের audit retention।

### Journey E — Failed Auth Investigation

**Actors:** BDI Admin · **Trigger:** পুনরাবৃত্ত failed auth alert · **Outcome:** Resolution + সম্ভাব্য flag।

1. `/BDI/AccessPoints` Failed Auth queue severity flag করে (Routine / Suspicious / Critical)।
2. Admin পর্যালোচনা করে; [MC](MC.md)-এর মাধ্যমে CCTV-এর সাথে correlate করে।
3. Actions — Verify role change, Re-enrol, Lock zone, HR-এর জন্য Flag।
4. Case closed; root cause documented।

### Journey F — Firmware Rollout

**Actors:** ITAdmin · **Trigger:** Vendor patch পাওয়া গেল · **Outcome:** rollback option সহ fleet updated।

1. `/BDI/BiometricDevices` Firmware Management → নতুন image uploaded।
2. Rollout plan — low-activity window (যেমন, 03:00), প্রতি device-এ pre-flight checks।
3. Phased deploy (dev → test → 10% → 100%); rollback ready।
4. Firmware compliance report `/BDI/BdiReports`-এ প্রতিফলিত হয়।

### Journey G — Critical Device Down (BCP)

**Actors:** ITAdmin → ED Charge · **Trigger:** ICU door device offline · **Outcome:** BCP manual-override protocol + vendor dispatch।

1. `/BDI/BdiDashboard` critical zone-এর জন্য offline alert → escalation matrix fire করে।
2. BCP manual-override keys activate হয়; physical supervision; hand-log access।
3. AMC-তে vendor dispatched; device আবার online; audit trail closed।
4. SLA breach logged; systemic fix-এর জন্য post-mortem।

---

## 7. সম্পর্কিত Modules

- [HRM](HRM.md) — attendance উৎস।
- [MC](MC.md) — device health + CCTV cross-link।
- [AMS](AMS.md) — device-গুলো অ্যাসেট হিসেবে tracked।
- [ACARE](ACARE.md) — discharge verification-এর জন্য patient identity।
- [PHAR](PHAR.md) — narcotic cabinet access।
- [TRANS](TRANS.md) — blood bank vault access।
- [OTM](OTM.md) — OT zone access।
- [RBAC](RBAC.md) — role + permissions সঙ্গতিপূর্ণ।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/BDI_Menu_Structure.md](../../HMS.Web/docs/all/BDI_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/BDI_Task_List.md](../../HMS.Web/docs/all/BDI_Task_List.md)
- Prototype: [HMS.Web/docs/all/BDI_Prototype.html](../../HMS.Web/docs/all/BDI_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#bdi--biometric-device-integration)
