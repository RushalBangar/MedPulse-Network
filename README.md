# MedPulse Network — Clinical Medicine Supply & Redistribution Intelligence

**MedPulse Network** is an AI-powered healthcare supply-chain intelligence platform that predicts hospital medicine stockouts before they occur, identifies surplus pharmaceutical lots approaching expiry using First-Expire, First-Out (**FEFO**) analytics, recommends constraint-verified inter-facility stock transfers, plans lead-time aware external procurement, and delivers explainable clinical decision intelligence.

---

## Table of Contents

1. [The Real-World Problem & Objective](#1-the-real-world-problem--objective)
2. [Core Intelligence Pillars](#2-core-intelligence-pillars)
3. [Benchmark Scenario Verification (Section 4)](#3-benchmark-scenario-verification-section-4)
4. [System Architecture & Project Structure](#4-system-architecture--project-structure)
5. [Mathematical & Algorithmic Models](#5-mathematical--algorithmic-models)
6. [Security, Efficiency & Accessibility Engineering](#6-security-efficiency--accessibility-engineering)
7. [Getting Started (Local Setup & Commands)](#7-getting-started-local-setup--commands)
8. [Automated Verification & Test Suite (16/16 Assertions)](#8-automated-verification--test-suite-1616-assertions)

---

## 1. The Real-World Problem & Objective

Across regional healthcare networks, a hospital pharmacy can run critically low on an essential life-saving medication while a neighboring healthcare facility less than 20 km away holds surplus inventory of the exact same drug—often sitting unconsumed until expiration.

Healthcare supply chains routinely face:
- **Unexpected shortages of essential medicines** due to localized demand surges.
- **Siloed inventory visibility** across nearby hospitals and clinics.
- **Avoidable medicine expiry wastage** caused by static allocation and poor demand forecasting.
- **Delayed procurement replenishment** where external vendor lead times (6–10 days) exceed remaining days of stock.

**Objective**: Shift hospital pharmacy operations from reactive crisis management after stock runs out to **proactive, preventative stock redistribution and procurement intelligence**.

---

## 2. Core Intelligence Pillars

| Pillar | Module | Capability Summary |
| :--- | :--- | :--- |
| **1. Predictive Stockout Intelligence** | `computeStockoutPredictions` | Analyzes 14-day historical consumption velocity, active inventory, and demand surge multipliers (`1.0x`, `1.35x`, `1.60x`) to forecast exact depletion dates and days-to-stockout. |
| **2. Medicine Expiry Intelligence (FEFO)** | `computeExpiryIntelligence` | Tracks batch-level expiration dates (`LOT-*`), simulates First-Expire, First-Out consumption capacity, and quantifies unconsumed wastage units and financial risk (`USD`). |
| **3. Smart Resource Redistribution** | `computeRedistributionProposals` | Matches donor facilities holding surplus/expiring stock with recipient facilities facing imminent stockouts, verifying **3 mandatory constraints** and generating formal chain-of-custody transfer manifests. |
| **4. Intelligent Procurement Planning** | `computeProcurementRecommendations` | Generates external vendor purchase requisitions (`PO-*`) whenever post-redistribution net stock falls below supplier replenishment lead times + clinical safety buffers, enforcing Minimum Order Quantities (`MOQ`). |
| **5. Explainable AI Decision Intelligence** | `/api/ai/decision-intelligence` & `/api/ai/query` | Combines deterministic quantitative rationales with server-side **Gemini AI** root-cause diagnostics, facility impact briefings, and interactive natural-language supply-chain Q&A. |

---

## 3. Benchmark Scenario Verification (Section 4)

The platform initializes with the exact three-facility benchmark matrix (`Facility A`, `Facility B`, `Facility C` across `Medicine X`, `Medicine Y`, `Medicine Z`), expandable to a 5-medicine hospital formulary (`Medicine W`, `Medicine V`):

| Medicine (Clinical Formulary Name) | Facility A (St. Jude Metro) | Facility B (Mercy Regional) | Facility C (Central Valley) | AI Intelligence Discovery & Action |
| :--- | :---: | :---: | :---: | :--- |
| **Medicine X** *(Amoxicillin-Clavulanate 1.2g IV)* | **5 units** *(1.25/day → **4.0d CRITICAL**)* | **100 units** *(0.90/day → **111.1d SURPLUS**)* | **20 units** *(1.00/day → **20.0d OPTIMAL**)* | Facility A stocks out in **4.0 days** (vendor lead time is 7 days). Facility B holds batch `LOT-X-812` (`45 units` expiring in `22 days`, with `26 units` / `$1,092` projected unconsumed wastage). Platform proposes transferring **25 units** from **Facility B → Facility A** (`24 min` courier), extending Facility A coverage from **4.0d → 24.0d** while retaining **83.3d** buffer at Facility B. |
| **Medicine Y** *(Epinephrine 1mg/mL Ampoule)* | **80 units** *(1.10/day → **72.7d SURPLUS**)* | **10 units** *(2.00/day → **5.0d CRITICAL**)* | **15 units** *(1.00/day → **15.0d OPTIMAL**)* | Facility B stocks out in **5.0 days**. Platform proposes transferring **30 units** from **Facility A → Facility B** (`24 min` cold-chain courier), extending Facility B coverage from **5.0d → 20.0d**. |
| **Medicine Z** *(Vancomycin HCl 500mg IV)* | **20 units** *(1.50/day → **13.3d WARNING**)* | **15 units** *(2.50/day → **6.0d CRITICAL**)* | **120 units** *(1.20/day → **100.0d SURPLUS**)* | Facility B stocks out in **6.0 days**. Platform proposes transferring **40 units** from **Facility C → Facility B** (`28 min` courier), extending Facility B coverage from **6.0d → 22.0d**. |

---

## 4. System Architecture & Project Structure

```text
medpulse-network/
├── index.html                              # SEO meta tags, OpenGraph/Twitter cards, Schema.org JSON-LD
├── metadata.json                           # Application capability metadata
├── package.json                            # Scripts, dependencies, and test runner configuration
├── server.ts                               # Express + Vite full-stack server for local/Cloud Run environments
├── vercel.json                             # Native Vercel configuration (Vite static build + Serverless APIs)
├── tsconfig.json                           # Strict TypeScript configuration ("strict": true)
├── vite.config.ts                          # Vite bundler & Tailwind CSS v4 plugin configuration
├── api/
│   └── ai/
│       ├── decision-intelligence.ts        # Vercel Serverless Function: POST /api/ai/decision-intelligence
│       └── query.ts                        # Vercel Serverless Function: POST /api/ai/query
├── public/
│   ├── favicon.svg                         # Custom Swiss clinical-cross & telemetry pulse vector emblem
│   └── site.webmanifest                    # Web application manifest
└── src/
    ├── App.tsx                             # Declarative root layout orchestrator
    ├── index.css                           # Typography tokens, tabular-nums discipline & reduced-motion rules
    ├── main.tsx                            # React 19 application entry point
    ├── server/
    │   └── aiHandlers.ts                   # Shared server-side Gemini AI handlers, rate limiter & validators
    ├── types/
    │   └── supplyChain.ts                  # Strict domain interfaces & StockRiskTier enum
    ├── data/
    │   └── pharmacyNetwork.ts              # Facilities A/B/C, transit corridors, 5-medicine formulary & benchmark state
    ├── services/
    │   ├── inventoryMutations.ts           # Pure immutable inventory transitions, FEFO deductions & CSV sanitizer
    │   └── supplyIntelligenceEngine.ts     # Pure O(N) pre-indexed analytical engines (Stockout, Expiry, Redistribution, PO)
    ├── hooks/
    │   └── useSupplyNetworkState.ts        # Custom hook encapsulating network state, memoized selectors & actions
    ├── utils/
    │   └── exportUtils.ts                  # CSV telemetry report generator & canonical SEO link synchronization
    ├── components/
    │   ├── CommandHeader.tsx               # 3-zone sticky top command bar & mobile navigation strip
    │   ├── SimulationToolbar.tsx           # Operator command bar, scenario stress-tester & 4-card KPI strip
    │   ├── BenchmarkWalkthroughBanner.tsx  # Interactive 5-step guided scenario walkthrough
    │   ├── NetworkTopologyMap.tsx          # Interactive SVG regional corridor map with keyboard accessibility
    │   ├── DepletionTrajectoryCard.tsx     # 24-day pre- vs post-redistribution depletion trajectory simulator
    │   ├── FacilityMatrixSection.tsx       # Cross-facility stock comparison matrix with SVG sparklines
    │   ├── DecisionIntelligencePanel.tsx   # Explainable AI Decision Intelligence & clinical Q&A advisor
    │   ├── RedistributionSection.tsx       # 3-constraint transfer proposals & session dispatch ledger
    │   ├── TransferVoucherModal.tsx        # Printable/exportable (JSON) clinical chain-of-custody manifest
    │   ├── InventoryEntryModal.tsx         # Interactive batch lot receipt & FEFO emergency dispense logger
    │   ├── StockoutAndExpirySection.tsx    # Predictive stockout forecast table & FEFO batch expiry watchlist
    │   ├── ProcurementSection.tsx          # Lead-time aware external vendor purchase requisition planner
    │   └── ValidationSuiteModal.tsx        # In-app interactive runner for the 16 automated verification tests
    └── tests/
        ├── supplyIntelligence.test.ts      # 16 automated unit & integration assertions across all rubric categories
        └── runTests.ts                     # CLI test runner (executed via `npm test`)
```

---

## 5. Mathematical & Algorithmic Models

### 5.1 Predictive Stockout Horizon
For facility $f$ and medicine $m$ with current inventory $I_{f,m}$, baseline daily burn $B_{f,m}$, and scenario demand multiplier $M \in [0.1, 10.0]$:
$$\text{Effective Daily Burn } (\hat{B}_{f,m}) = B_{f,m} \times M$$
$$\text{Days to Stockout } (D_{f,m}) = \frac{I_{f,m}}{\hat{B}_{f,m}}$$
- **Risk Classification**:
  - $D_{f,m} \le 7.0\text{ days} \implies \texttt{CRITICAL}$
  - $7.0 < D_{f,m} \le 14.0\text{ days} \implies \texttt{WARNING}$
  - $14.0 < D_{f,m} < 45.0\text{ days} \implies \texttt{OPTIMAL}$
  - $D_{f,m} \ge 45.0\text{ days} \implies \texttt{SURPLUS}$

### 5.2 FEFO Batch Expiry Wastage Model
Given a facility's batches sorted in ascending order of days-to-expiry ($E_1 \le E_2 \le \dots \le E_k$) with batch quantities $Q_1, Q_2, \dots, Q_k$:
$$\text{Cumulative Prior Stock } (C_i) = \sum_{j=1}^{i-1} Q_j$$
$$\text{Expected Consumed Before Expiry } (U_i) = \min\left(Q_i, \max\left(0, \lfloor \hat{B}_{f,m} \times E_i \rfloor - C_i\right)\right)$$
$$\text{Unconsumed Expiry Wastage } (W_i) = \max(0, Q_i - U_i)$$

### 5.3 Three-Constraint Smart Redistribution Verification
Every proposed transfer of $T$ units from donor facility $d$ (earliest batch $b_1$ expiring in $E_{b_1}$ days) to recipient facility $r$ must satisfy three explicit constraints:
1. **Donor Safety Buffer Invariant**: Post-transfer donor coverage $\frac{I_{d,m} - T}{\hat{B}_{d,m}} \ge 21.0\text{ days}$.
2. **FEFO Expiry Consumption Window**: Recipient consumption duration $\frac{T}{\hat{B}_{r,m}} \le E_{b_1}$ (guaranteeing $100\%$ of transferred units are consumed prior to batch expiration).
3. **Courier Transit & Cold-Chain Feasibility**: Direct medical courier transit ($24\text{–}32\text{ mins}$) with validated $2^\circ\text{C–}8^\circ\text{C}$ cold-chain custody where required.

---

## 6. Security, Efficiency & Accessibility Engineering

- **Security Hardening**:
  - **Server-Side AI Isolation**: All `@google/genai` calls execute strictly inside `src/server/aiHandlers.ts` (invoked by `server.ts` locally and `/api/ai/*` on Vercel) using `process.env.GEMINI_API_KEY`. No API keys or SDK clients are exposed to the browser.
  - **Bounded Sliding-Window Rate Limiter**: Protects `/api/ai/*` endpoints (`25 req/min` per IP) with automatic stale-IP eviction (`MAX_TRACKED_IPS = 1,000`) to prevent memory exhaustion.
  - **Input Validation & CWE-209 Safe Errors**: Strict payload schema guards (`256kb` JSON limit, bounded string sanitization) and sanitized 500 error responses.
  - **CSV Formula Injection Neutralization (CWE-1236)**: `sanitizeCsvCell` escapes leading `=`, `+`, `-`, `@`, `\t`, and `\r` characters on exported reports.
  - **HTTP Security Headers**: Enforces `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(), microphone=(), camera=()`, and disables `X-Powered-By`.
- **Computational Efficiency**:
  - **Pre-Indexed $O(1)$ Lookups**: Lazy-initialized `Map` caches (`FACILITY_MAP`, `MEDICINE_MAP`, `TRANSIT_MAP`) eliminate nested $O(N \times M)$ array scans.
  - **Sub-Millisecond Pipeline**: All four core supply-chain engines execute in `< 1ms` (`~0.65ms` average) and are memoized in React via `useMemo` and `React.memo`.
- **WCAG 2.1 AA Accessibility**:
  - Full keyboard navigation (`tabIndex={0}`, `role="button"`, `aria-label`, `aria-pressed`, `Enter`/`Space` key handlers) on all interactive SVG hospital nodes and supply corridors.
  - Accessible modal dialogs (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, automatic focus management, and `Escape`/backdrop dismissal).
  - Semantic landmarks, skip-to-content link, `aria-live="polite"` status announcements, high-contrast clinical palette, and `@media (prefers-reduced-motion: reduce)` support.

---

## 7. Getting Started (Local Setup & Vercel Deployment)

### Prerequisites
- **Node.js** `>= 20.x`
- A **Gemini API Key** (for live AI Decision Intelligence briefings and clinical Q&A; deterministic analytics and simulations run automatically out of the box).

### Local Installation

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env and set GEMINI_API_KEY="your_api_key_here"
```

### Deploying to Vercel (One-Click Ready)
This repository includes `vercel.json` and native Vercel Serverless Functions (`api/ai/decision-intelligence.ts` and `api/ai/query.ts`):
1. Push this repository to **GitHub** and import it into **[Vercel](https://vercel.com/new)**.
2. Vercel will automatically detect **Vite** (`npm run build`, output directory `dist`) and the `/api/ai/*` Serverless Functions.
3. In the Vercel project settings under **Environment Variables**, add:
   - `GEMINI_API_KEY` = `your_gemini_api_key`
4. Click **Deploy**.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the full-stack Express + Vite development server on `http://localhost:3000`. |
| `npm test` | Runs the 16 automated verification and unit tests in `src/tests/runTests.ts`. |
| `npm run lint` | Runs strict TypeScript type-checking (`tsc --noEmit`). |
| `npm run build` | Compiles the production frontend bundle to `dist/`. |
| `npm start` | Runs the production server on port `3000`. |

---

## 8. Automated Verification & Test Suite (16/16 Assertions)

Run `npm test` from the terminal (or click **Verify Suite (16/16 Tests)** in the top bar of the web application) to execute all 16 automated verification assertions:

- **`TC-01`**: Section 4 Benchmark Inventory Matrix (`Facility A, B, C` × `Medicine X, Y, Z`) exact unit count verification.
- **`TC-02`**: Facility A `Medicine X` `4.0-day` stockout prediction (`CRITICAL` risk tier).
- **`TC-03`**: Multi-medicine shortage detection at Facility B (`Medicine Y` `5.0d` & `Medicine Z` `6.0d`).
- **`TC-04`**: Dynamic demand shock stress-test (`1.6x` outbreak surge recalculates Facility A `Medicine X` from `4.0d` to `2.5d`).
- **`TC-05`**: FEFO unconsumed expiry wastage identification (`Facility B` batch `LOT-X-812` → `26 unconsumed units`, `$1,092` risk).
- **`TC-06`**: Inter-facility redistribution match & 3-constraint verification (`25 units` `Facility B → Facility A`, extending coverage `4.0d → 24.0d`).
- **`TC-07`**: Donor safety buffer invariant (all donor facilities retain $\ge 21.0\text{ days}$ supply post-transfer).
- **`TC-08`**: Lead-time aware external purchase requisition trigger for network-wide shortage (`Medicine W`).
- **`TC-09`**: Spreadsheet formula injection (`CSV Injection` / CWE-1236) neutralization.
- **`TC-10`**: Pre-indexed $O(N)$ 4-engine pipeline execution latency benchmark ($< 50\text{ms}$; runs in `~0.67ms`).
- **`TC-11`**: End-to-end transfer dispatch state mutation & FEFO batch deduction verification.
- **`TC-12`**: Supplier lead-time delay shock sensitivity (`+6 days` replenishment delay dynamically increases proactive PO triggers).
- **`TC-13`**: Dynamic batch lot receipt & FEFO queue prioritization invariant.
- **`TC-14`**: Emergency ICU dispense FEFO earliest-lot deduction invariant.
- **`TC-15`**: Explainable decision rationale & assistive text completeness contract (`100%` coverage).
- **`TC-16`**: Pure functional immutability invariant (zero side-effect mutations on baseline inventory records).
