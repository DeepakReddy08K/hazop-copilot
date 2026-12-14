# HAZOP Assistant — Process Hazard Analysis (PHA) & Safety Engineering Tool

An engineering workflow tool designed to standardize and accelerate **Hazard and Operability (HAZOP)** studies for chemical process facilities. Built around **IEC 61882** methodology, it replaces fragmented Excel hazard worksheets with structured node-by-node deviation analysis, semi-quantitative **5×5 risk matrix** scoring, automated **PDF/Excel PHA report generation**, and AI-assisted hazard drafting under strict human-in-the-loop engineering review.

## Chemical Process Safety Capabilities
- **Node & Design Intent Modeling:** Structures process units (Storage Tanks, Reactors, Heat Exchangers, Distillation Columns, Pipelines, Pumps) with explicit design intent, operating envelopes (pressure, temperature, flow), and hazardous chemical inventories.
- **Valid Parameter × Guide Word Matrix:** Enforces physically meaningful process deviations across **Flow, Pressure, Temperature, Level, and Composition** (e.g., excluding non-physical combinations such as *Reverse Temperature*).
- **Human-in-the-Loop Hazard Drafting:** Uses LLM reasoning constrained to unit-specific operating conditions and chemical hazards to draft potential **Causes**, **Consequences**, **Existing/Typical Safeguards**, and **Actionable Recommendations**—while requiring engineer verification before acceptance.
- **Semi-Quantitative 5×5 Risk Ranking:** Calculates Risk Score ($S \times L$) across standardized Severity (Negligible to Catastrophic) and Likelihood (Rare to Almost Certain) scales, categorizing hazards into **Low, Medium, High, and Extreme** risk tiers with facility-wide risk matrix aggregation.
- **Audit-Ready PHA Deliverables:** Exports standardized HAZOP study worksheets to **PDF** and multi-sheet **Excel** workbooks with full traceability and review sign-off footers.

## Project Structure
```text
hazop-assistant/
├── client/          # Process safety interface (React + Vite)
├── server/          # HAZOP rule engine, SQLite persistence & LLM integration
├── .gitignore
└── README.md