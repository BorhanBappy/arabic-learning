# BDI — Biometric & Access Control

**Module code:** `BDI`
**Area folder:** [HMS.Web/Areas/BDI/](../../HMS.Web/Areas/BDI/)
**Sidebar group:** *Biometric & Access Control* · icon `fa fa-lock` · order `28`
**Status:** 🟡 ~15% — stub controllers; device registry + live status prototype live

---

## 1. Overview

BDI is the **biometric device platform** — 18 deployed devices (fingerprint, face, RFID) managing staff + patient + visitor enrolment, access control (14 zone rules), attendance feed to [HRM](HRM.md), restricted-area audit (OT narcotic cabinet, blood bank vault, NICU), and BCP invocation when critical-zone devices fail. 24/7 operations with 7-year audit retention per ISO 27001 and PDPA.

Primary users: **ITAdmin**. Attendance source of truth for [HRM](HRM.md); patient identity anchor for [ACARE](ACARE.md) discharge verification.

---

## 2. Menu & Submenu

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

| Route | Page | What it's for |
|-------|------|---------------|
| `/BDI/BdiDashboard` | Dashboard | KPIs — deployed devices, enrolled staff/patients, today's auth events, success rate, anomalies, visitor passes. Live event stream. |
| `/BDI/BiometricDevices` | Biometric Devices | 18 devices — model, vendor, location, IP, firmware, [AMS](AMS.md) asset tag. Health monitor + firmware rollout. |
| `/BDI/AccessPoints` | Access Points | 14 access profiles — zone × role × time window × modality × enforcing devices. Failed auth investigation queue. |
| `/BDI/Attendance` | Attendance | Enrollment + live event firehose; integration with [HRM](HRM.md) (22:00 daily sync). |
| `/BDI/ShiftManagement` | Shift Management | Shift schedules aligned with access rules; restricted-area dual-auth configuration. |
| `/BDI/BdiReports` | Reports | 14 reports — Device Uptime, Auth Success Rate, Anomaly, Restricted Area, Visitor Pass Audit, HRM Sync, Firmware Compliance, SLA Performance. |

> The prototype covers 7 menu groups (Overview, Devices, Enrollment, Access Control, Integrations, Monitoring, Insights). In the current build they are tabs / sub-views of the 6 controllers above.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `bdi` | Module root |
| `bdi.device` | Device registry + live status |
| `bdi.attendance` | Attendance integration |
| `bdi.access` | Access rules + event log |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| ITAdmin | ✅ | ✅ | ✅ | ⛔ | **Primary** — device + access admin |
| HRManager | ✅ | ⛔ | ⛔ | ⛔ | View attendance data |

Slug pattern: `bdi`, `mc`, `ams`.

---

## 5. Key Features

- **18 devices** real-time heartbeat (30s ping) with WebSocket push.
- **Multi-modal enrolment** — Fingerprint + Face + RFID; quality thresholds per zone.
- **3-type enrolment** — 466 staff + 1,676 patients + active visitor passes.
- **14 access profiles** — zone × role × time-window × modality.
- **Access Log firehose** — ~14.8K events/day; 7-year FY-partitioned retention.
- **Failed Auth Investigation** — CCTV link + actions (Verify / Re-enrol / Lock / Flag).
- **HRM Sync** — 22:00 daily push; BDI is source of truth for attendance.
- **Restricted-area dual-auth** for narcotic cabinet, blood bank vault.
- **Firmware Management** — planned rollouts with pre-flight checks and rollback.
- **BCP Invocation** for critical-zone device failure.

---

## 6. User Journeys (Full Workflow)

### Journey A — Staff Daily Attendance

**Actors:** Staff · **Trigger:** Shift start · **Outcome:** IN event recorded; 22:00 sync to [HRM](HRM.md).

1. Staff scans biometric at gate → `/BDI/Attendance` live firehose captures.
2. Rule engine validates — allowed zone + shift start time; grants access.
3. Throughout day, any restricted-area access adds to log.
4. 22:00 nightly push to [HRM](HRM.md) `/HRM/Attendance` → IN/OUT pairing + late/early flags.

### Journey B — Patient Self-Kiosk Enrolment (OPD)

**Actors:** Patient + Reception · **Trigger:** First visit · **Outcome:** Patient enrolled; linked to HMS ID.

1. Patient at self-service kiosk; identity verified via NID + mobile OTP.
2. Fingerprint + face captured; quality check passes.
3. Enrolment linked to [ACARE](ACARE.md) HMS ID; syncs to all 18 devices in 30s.
4. Thereafter, patient can authenticate at discharge / pharmacy counter.

### Journey C — Visitor Pass Issuance

**Actors:** Reception → Visitor · **Trigger:** Visitor arrives for IPD patient · **Outcome:** 24h pass with zone restrictions.

1. Kiosk captures NID + photo + thumb; visit purpose + inpatient HMS ID.
2. Allowed zones + time window set per patient's ward rules.
3. Pass prints with QR / RFID; auto-expires in 24h.
4. Every access scan logged; exit auto-cancels pass.

### Journey D — Narcotic Cabinet Access (dual-auth)

**Actors:** Pharmacist + Witness · **Trigger:** Controlled drug needed · **Outcome:** Cabinet opens with dual-auth log.

1. Pharmacist taps on cabinet device → prompt for witness.
2. Witness pharmacist taps within 30s window → both biometrics verified.
3. Cabinet unlocks; event logged with both IDs.
4. 7-year audit retention per DGDA requirement.

### Journey E — Failed Auth Investigation

**Actors:** BDI Admin · **Trigger:** Repeated failed auth alert · **Outcome:** Resolution + possible flag.

1. `/BDI/AccessPoints` Failed Auth queue flags severity (Routine / Suspicious / Critical).
2. Admin reviews; correlates with CCTV via [MC](MC.md).
3. Actions — Verify role change, Re-enrol, Lock zone, Flag for HR.
4. Case closed; root cause documented.

### Journey F — Firmware Rollout

**Actors:** ITAdmin · **Trigger:** Vendor patch available · **Outcome:** Fleet updated with rollback option.

1. `/BDI/BiometricDevices` Firmware Management → new image uploaded.
2. Rollout plan — low-activity window (e.g., 03:00), pre-flight checks per device.
3. Phased deploy (dev → test → 10% → 100%); rollback ready.
4. Firmware compliance report reflects on `/BDI/BdiReports`.

### Journey G — Critical Device Down (BCP)

**Actors:** ITAdmin → ED Charge · **Trigger:** ICU door device offline · **Outcome:** BCP manual-override protocol + vendor dispatch.

1. `/BDI/BdiDashboard` offline alert for critical zone → escalation matrix fires.
2. BCP manual-override keys activate; physical supervision; hand-log access.
3. Vendor dispatched on AMC; device back online; audit trail closed.
4. SLA breach logged; post-mortem for systemic fix.

---

## 7. Related Modules

- [HRM](HRM.md) — attendance source.
- [MC](MC.md) — device health + CCTV cross-link.
- [AMS](AMS.md) — devices are tracked as assets.
- [ACARE](ACARE.md) — patient identity for discharge verification.
- [PHAR](PHAR.md) — narcotic cabinet access.
- [TRANS](TRANS.md) — blood bank vault access.
- [OTM](OTM.md) — OT zone access.
- [RBAC](RBAC.md) — role + permissions aligned.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/BDI_Menu_Structure.md](../../HMS.Web/docs/all/BDI_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/BDI_Task_List.md](../../HMS.Web/docs/all/BDI_Task_List.md)
- Prototype: [HMS.Web/docs/all/BDI_Prototype.html](../../HMS.Web/docs/all/BDI_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#bdi--biometric-device-integration)
