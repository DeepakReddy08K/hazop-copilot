# HAZOP Assistant — Process Hazard Analysis (PHA) & Safety Engineering Tool

An engineering workflow tool designed to standardize and accelerate **Hazard and Operability (HAZOP)** studies for chemical process facilities. Built around **IEC 61882** methodology, it replaces fragmented Excel hazard worksheets with structured node-by-node deviation analysis, semi-quantitative **5×5 risk matrix** scoring, automated **PDF/Excel PHA report generation**, and AI-assisted hazard drafting under strict human-in-the-loop engineering review.

---

## Chemical Process Safety Capabilities
- **Process Node & Design Intent Modeling:** Structures unit operations (Reactors, Distillation Columns, Heat Exchangers, Storage Vessels, Compressors/Pumps, Pipelines) with explicit design intent, operating envelopes (pressure, temperature, flow), and hazardous chemical inventories.
- **IEC 61882 Parameter × Guide Word Rule Engine:** Enforces physically meaningful process deviations across **Flow, Pressure, Temperature, Level, and Composition**, preventing non-physical combinations (such as *Reverse Temperature*) while supporting custom unit-specific deviations.
- **Human-in-the-Loop Hazard Drafting:** Uses LLM reasoning constrained to equipment type, operating conditions, and chemical hazards to draft potential **Causes**, **Consequences**, **Existing/Typical Safeguards**, and **Actionable Recommendations**—requiring explicit engineer review (`Accept`, `Edit then accept`, or `Dismiss`) before saving.
- **Semi-Quantitative 5×5 Risk Ranking:** Computes Risk Score ($S \times L$) across standardized Severity (1 Negligible to 5 Catastrophic) and Likelihood (1 Rare to 5 Almost Certain) scales, categorizing hazards into **Low (1–4)**, **Medium (5–9)**, **High (10–16)**, and **Extreme (17–25)** tiers with facility-wide risk matrix aggregation.
- **Audit-Ready PHA Deliverables:** Exports standardized HAZOP study worksheets to landscape **PDF** reports and multi-sheet **Excel** workbooks (Study Summary + one worksheet per process node) with engineering review traceability footers.

---

## System Architecture
```text
hazop-copilot/
├── client/                  # React (Vite) + React Router process safety interface
│   └── src/
│       ├── api/             # REST client wrapper
│       ├── pages/           # Dashboard, Study, Node, Deviation Review, 5x5 Risk Matrix
│       └── utils/           # PDF (jsPDF) & multi-sheet Excel (ExcelJS) report generators
├── server/                  # Node.js + Express + SQLite (node:sqlite) + Gemini API
│   └── src/
│       ├── config/          # IEC 61882 parameter-guideword matrix & risk thresholds
│       ├── controllers/     # Study, Node, Deviation & context-constrained AI endpoints
│       ├── db/              # Cascade-enforced SQLite schema & T-101 seed script
│       └── routes/          # RESTful API routing
├── docs/screenshots/        # Application workflow screenshots
└── README.md