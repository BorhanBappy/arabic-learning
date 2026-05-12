# {CODE} — {Module Name}

> Template for HMS per-module user manual pages. Copy this file and fill in each section.

**Module code:** `{CODE}`
**Area folder:** [HMS.Web/Areas/{CODE}/](../../HMS.Web/Areas/)
**Sidebar group:** *{Sidebar Title}* · icon `fa fa-{icon}` · order `{n}`
**Status:** ⬜ Not started · 🟡 In progress · 🟢 Complete

---

## 1. Overview

One or two paragraphs describing the module's business purpose — what real-world hospital problem it solves, who uses it, and which upstream / downstream modules it interacts with.

---

## 2. Menu & Submenu

Top-level menu label in the sidebar and every page under it.

```
{Sidebar Title}
├── Dashboard                       → /{code}/{code}dashboard
├── Page A                          → /{code}/pagea
│   ├── List                        → /{code}/pagea
│   ├── Add / Edit                  → /{code}/pagea/add
│   └── Details                     → /{code}/pagea/details/{id}
├── Page B                          → /{code}/pageb
└── Reports                         → /{code}/{code}reports
```

### URL Reference

Every route in this module with a one-line purpose. Keep this table in sync with the controller list.

| # | Route | Page | What it's for |
|---|-------|------|---------------|
| 1 | `/{code}/{code}dashboard` | Dashboard | Module landing page with KPIs / pending items. |
| 2 | `/{code}/pagea` | Page A list | Searchable list of {entities}. |
| 3 | `/{code}/pagea/add` | Page A — Add | Create new {entity}. |
| 4 | `/{code}/pagea/edit/{id}` | Page A — Edit | Edit existing {entity}. |
| 5 | `/{code}/pagea/details/{id}` | Page A — Details | Read-only detail view. |
| 6 | `/{code}/{code}reports` | Reports | Module reports index. |

---

## 3. Permissions

Every permission slug that gates a page or action in this module. Pulled from `HMS.Common/Values/Permissions.cs` and the DB `rbac_permissions` table.

| Slug | Scope | Granted to |
|------|-------|-----------|
| `{code}` | Module root | SuperAdmin, Admin, {role} |
| `{code}.page-a` | Page A | SuperAdmin, Admin, {role} |
| `{code}.page-a.create` | Create on Page A | SuperAdmin, Admin |
| `{code}.page-a.delete` | Delete on Page A | SuperAdmin |

---

## 4. Roles with Access

Which of the 20 seeded roles can open this module and what they are allowed to do.

| Role | View | Add | Edit | Delete | Special |
|------|:---:|:---:|:---:|:---:|---------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | All |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| {Primary role} | ✅ | ✅ | ✅ | ⛔ | Primary user |
| {Secondary role} | ✅ | ⛔ | ⛔ | ⛔ | Read-only |

---

## 5. Key Features

- Feature 1 — one line each
- Feature 2
- Feature 3

---

## 6. User Journeys (Full Workflow)

Write one journey per real-world scenario in this module. Each journey is a numbered walk-through tracing exactly which screens are used, by which role, in what order — so an operator can follow it as a day-1 training script.

### Journey A — {Primary scenario title}

**Actors:** {Role(s)} · **Trigger:** {what starts it} · **Outcome:** {end state}

1. **{Role}** navigates to `/{code}/pagea` → clicks **New**.
2. Fills required fields → clicks **Save** → redirected to details page.
3. Secondary role opens `/{code}/pageb` → sees the new record in the queue.
4. … (continue until terminal state: completed / closed / settled).

### Journey B — {Alternate scenario title}

**Actors:** {Role} · **Trigger:** {what starts it} · **Outcome:** {end state}

1. …
2. …

### Journey C — {Edge-case / exception scenario}

**Actors:** {Role} · **Trigger:** {what starts it} · **Outcome:** {end state}

1. …

---

---

## 7. Related Modules

- [ACARE](ACARE.md) — upstream/downstream relationship
- [PCARE](PCARE.md) — …

---

## 8. Reference Docs

- Feature list: [HMS.Web/docs/all/{CODE}_Feature_List.md](../../HMS.Web/docs/all/) (if present)
- Menu structure: [HMS.Web/docs/all/{CODE}_Menu_Structure.md](../../HMS.Web/docs/all/) (if present)
- Prototype: [HMS.Web/docs/all/{CODE}_Prototype.html](../../HMS.Web/docs/all/) (if present)
