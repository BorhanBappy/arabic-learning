# HK — Housekeeping ও Environmental Services

**Module code:** `HK`
**Area folder:** [HMS.Web/Areas/HK/](../../HMS.Web/Areas/HK/)
**Sidebar group:** *Housekeeping* · icon `fa fa-home` · order `15`
**Status:** 🟡 ~15% — stub controllers; workflow prototype লাইভ

---

## 1. সংক্ষিপ্ত পরিচিতি

HK-এর দায়িত্বে থাকে **হাসপাতাল জুড়ে environmental services** — routine cleaning schedule, on-demand service request (spill, terminal clean, VIP area), discharge-এর পর room turnover, waste segregation ও vendor pickup (cradle-to-grave manifest সহ), pest control, quality audit (visual + ATP bioluminescence), chemical register (MSDS), এবং outsourced vendor-এর সাথে contract/bill reconciliation।

প্রধান ব্যবহারকারী: **HousekeepingSupervisor**, Housekeeper, outsourced vendor staff। bed turnover-এর জন্য [WBM](WBM.md) এবং terminal clean-এর জন্য [CSSD](CSSD.md)-এর সাথে ঘনিষ্ঠভাবে integrated।

---

## 2. মেনু ও সাবমেনু

```
Housekeeping (HK)
├── Dashboard                           → /HK/HkDashboard
├── Daily Schedules                     → /HK/HkSchedule
├── Room Inspection                     → /HK/RoomInspection
└── Insights
    └── Reports                         → /HK/HkReports
```

### URL রেফারেন্স

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/HK/HkDashboard` | Dashboard | KPI — open requests, beds awaiting clean, avg turnover, SLA %, staff active। Live floor view। |
| `/HK/HkSchedule` | Daily Schedules | আজকের cleaning schedule + recurring schedule builder + periodic deep-clean planner + schedule compliance। |
| `/HK/RoomInspection` | Room Inspection | photo evidence সহ Audit scoring (visual + ATP), corrective-action tracking, audit score trends। |
| `/HK/HkReports` | Reports | Productivity, TAT, SLA Compliance, Contract Spend, Waste Volume, Audit Summary। |

> প্রোটোটাইপটি ১৬টি মেনু গ্রুপ কভার করে (Service Requests, Room Turnover, Location Mapping, Staff & Rosters, Waste Management, Pest Control, Supplies, Contracts, Service Log Book, Bills, Incidents, Quality Audits)। আজ এগুলো উপরের ৪টি controller-এর tabs / sub-views।

---

## 3. পারমিশন

| Slug | Scope |
|------|-------|
| `hk` | Module root |
| `hk.schedule` | Daily Schedules |
| `hk.inspection` | Room Inspection |

কোনো নির্দিষ্ট C# permission constant নেই।

---

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | নোট |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| HousekeepingSupervisor | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — schedule + audit + contracts |
| Nurse | ✅ | ✅ | ⛔ | ⛔ | কেবল service request তোলা |
| WardNurse | ✅ | ✅ | ⛔ | ⛔ | Request + turnover complete ack |

Slug pattern: `hk`।

---

## 5. মূল ফিচার

- **Live Floor View** — [WBM](WBM.md)-এর সাথে মিলিয়ে color-coded room status (clean/dirty/in-progress)।
- সরাসরি [WBM](WBM.md) Dirty status দ্বারা চালিত **Room turnover queue**; Standard 25 min বা Terminal 45-60 min।
- spill, biohazard, VIP area-র জন্য urgency + photo সহ **Service request**।
- location type-প্রতি **Frequency rules** (OT 3×/day, ward 2×/day, washroom hourly)।
- **Waste streams** — cradle-to-grave manifest সহ General / Infectious / Sharps / Chemical / Cytotoxic / Radioactive।
- **Pest control** — vendor schedule + sightings + treatment chemicals + validity।
- **Quality audits** — photo evidence সহ visual checklist + ATP RLU readings।
- **Chemical register (MSDS)** এবং risk zone-প্রতি PPE rules।
- SLA penalty auto-calculator সহ **Vendor bills**।

---

## 6. ইউজার জার্নি (সম্পূর্ণ Workflow)

### Journey A — Discharge-এর পর Bed Turnover

**Actors:** [WBM](WBM.md) → HK Housekeeper → Supervisor · **Trigger:** Patient discharge · **Outcome:** Bed পরবর্তী admission-এর জন্য প্রস্তুত।

1. [WBM](WBM.md) bed Dirty mark করে → turnover task স্বয়ংক্রিয়ভাবে zone housekeeper-এর জন্য `/HK/HkSchedule`-এ আসে।
2. Housekeeper mobile-এ accept করে → Standard (25 min) বা Terminal (45-60 min) clean করে।
3. Completion scan → supervisor random sample inspect করে → approve করে।
4. `/HK/HkDashboard` live floor view-তে bed Clean-এ বদলায় → [WBM](WBM.md) স্বয়ংক্রিয়ভাবে Available-এ sync করে।
5. `/HK/HkReports`-এ Turnover time analytics SLA compliance track করে।

### Journey B — Spill / Biohazard Service Request

**Actors:** Ward Nurse → Housekeeper → Supervisor · **Trigger:** corridor বা bay-তে spill · **Outcome:** Spill contained, cleaned, logged।

1. Nurse request তোলে — location, type (Biohazard), photo → priority HIGH → SLA 15 min।
2. নিকটতম housekeeper assigned; mobile alert; spill kit + PPE নিয়ে responds করে।
3. chemical register অনুযায়ী Decontamination; exposure time মানা হয়; completion log।
4. Supervisor review করে; near-miss / incident register-এ incident logged।

### Journey C — Daily / Periodic Schedule

**Actors:** Supervisor · **Trigger:** Shift শুরু · **Outcome:** staff-এর কাছে routine cleaning schedule dispatched।

1. Supervisor `/HK/HkSchedule`-এ zone-প্রতি আজকের scheduled task review করে।
2. Periodic deep-clean (OT quarterly, water tank half-yearly) due হিসেবে অন্তর্ভুক্ত।
3. Staff task list পায়; mobile-এ completion নিশ্চিত করে; photo evidence attached।
4. Schedule compliance % `/HK/HkReports`-এ যায়।

### Journey D — Quality Audit (ATP + visual)

**Actors:** Auditor · **Trigger:** Weekly audit schedule · **Outcome:** corrective action সহ audit score।

1. Auditor `/HK/RoomInspection` খোলে → zone বেছে নেয় → mobile checklist।
2. ATP swab reading capture — threshold-এর বিপরীতে RLU value; surface-প্রতি pass/fail।
3. Visual item scored; photo attached; overall score গণনা।
4. Issue তোলা হয় → corrective-action tracker → owner + due date → closure যাচাই।

### Journey E — Manifest সহ Waste Vendor Pickup

**Actors:** Waste Tech → Vendor · **Trigger:** নির্ধারিত pickup · **Outcome:** chain-of-custody manifest সহ Waste সংগ্রহ।

1. Central storage সিস্টেমে capture; vendor আসে; stream-প্রতি weight নেওয়া হয়।
2. Cradle-to-grave manifest তৈরি — HMS signed + vendor signed + disposal-site signed।
3. Regulatory chain সংরক্ষিত; storage refrigeration log review করা হয়।
4. Event closed; volume `/HK/HkReports` Waste Volume report-এ যায়।

### Journey F — SLA Penalty সহ Vendor Bill Reconciliation

**Actors:** HK Manager + [ACC](ACC.md) · **Trigger:** Monthly vendor invoice · **Outcome:** missed SLA-র জন্য bill adjusted; paid।

1. Vendor monthly bill submit করে; HK Manager contracts view-তে manpower + extras যাচাই করে।
2. সিস্টেম audit + TAT + complaint metric থেকে SLA penalty auto-calculate করে।
3. Net bill payment-এর জন্য [ACC](ACC.md)-এ routed; vendor performance scorecard আপডেট।

### Journey G — Pest Sighting Escalation

**Actors:** Staff (যে কেউ) → Pest Vendor · **Trigger:** Pest sighting রিপোর্ট · **Outcome:** Treatment + post-treatment inspection।

1. যেকোনো staff app-এ location + photo + severity সহ sighting তোলে।
2. Pest vendor scheduled; treatment চলে; chemical সিস্টেমে logged।
3. N দিন পর post-treatment inspection; closure যাচাই।
4. Recurrent zone preventive maintenance review-তে escalate করে।

---

## 7. সম্পর্কিত মডিউল

- [WBM](WBM.md) — bed turnover pipeline।
- [CSSD](CSSD.md) — terminal clean cross-team + infectious linen।
- [AMS](AMS.md) — cleaning equipment register।
- [IMS](IMS.md) / [SCM](SCM.md) — chemical + consumable stock।
- [HRM](HRM.md) — roster + attendance ([BDI](BDI.md) biometric feed)।
- [ACC](ACC.md) — vendor invoicing।
- [CRM](CRM.md) — patient complaint routing।
- [TD](TD.md) — staff training compliance।

---

## 8. রেফারেন্স ডক

- Menu structure: [HMS.Web/docs/all/HK_Menu_Structure.md](../../HMS.Web/docs/all/HK_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/HK_Task_List.md](../../HMS.Web/docs/all/HK_Task_List.md)
- Prototype: [HMS.Web/docs/all/HK_Prototype.html](../../HMS.Web/docs/all/HK_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#hk--housekeeping--environmental-services)
