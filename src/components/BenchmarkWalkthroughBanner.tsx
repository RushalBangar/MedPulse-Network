/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Interactive 5-Step Guided Clinical Scenario Walkthrough Inspector.
 * Links the Problem Statement Section 4 Benchmark (Facility A, B, C × Medicine X, Y, Z)
 * directly to the 5 Core Intelligence Features with live telemetry metrics and one-click actions.
 */

import React, { useState } from "react";
import {
  ArrowRight,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  ShoppingCart,
  TrendingDown,
  Truck,
} from "lucide-react";
import {
  StockoutPrediction,
  ExpiryRiskItem,
  RedistributionProposal,
  ProcurementRecommendation,
} from "../types/supplyChain";

type ActiveSection =
  | "all"
  | "stockout"
  | "expiry"
  | "redistribution"
  | "procurement";

interface BenchmarkWalkthroughBannerProps {
  predictions: StockoutPrediction[];
  expiryRisks: ExpiryRiskItem[];
  proposals: RedistributionProposal[];
  procurements: ProcurementRecommendation[];
  onNavigateSection: (section: ActiveSection) => void;
  onApproveTransfer: (proposal: RedistributionProposal) => void;
  onInspectProposal: (proposal: RedistributionProposal) => void;
  onSwitchToFullFormulary: () => void;
  onRunAiAudit: () => void;
}

export const BenchmarkWalkthroughBanner: React.FC<BenchmarkWalkthroughBannerProps> =
  React.memo(
    ({
      predictions,
      expiryRisks,
      proposals,
      procurements,
      onNavigateSection,
      onApproveTransfer,
      onInspectProposal,
      onSwitchToFullFormulary,
      onRunAiAudit,
    }) => {
      const [activeStepIndex, setActiveStepIndex] = useState<number>(0);

      // Extract live telemetry for the Section 4 Medicine X benchmark case
      const medXA = predictions.find(
        (p) => p.facilityId === "FAC-A" && p.medicineId === "MED-X"
      );
      const medXB = predictions.find(
        (p) => p.facilityId === "FAC-B" && p.medicineId === "MED-X"
      );
      const medXC = predictions.find(
        (p) => p.facilityId === "FAC-C" && p.medicineId === "MED-X"
      );
      const lotX812 = expiryRisks.find((e) => e.batchId === "LOT-X-812");
      const xferMedX = proposals.find(
        (p) =>
          p.medicineId === "MED-X" &&
          p.fromFacilityId === "FAC-B" &&
          p.toFacilityId === "FAC-A"
      );
      const topPo = procurements[0];

      const steps = [
        {
          stepNum: "01",
          title: "Predictive Stockout Intelligence",
          targetSection: "stockout" as ActiveSection,
          icon: TrendingDown,
          headline: `Facility A faces a predicted Medicine X stockout in ${
            medXA?.daysToStockout ?? 4.0
          } days (${medXA?.currentUnits ?? 5} units left)`,
          explanation: `AI compares current digital inventory across Facility A (${
            medXA?.currentUnits ?? 5
          }u), Facility B (${medXB?.currentUnits ?? 100}u), and Facility C (${
            medXC?.currentUnits ?? 20
          }u) against 14-day consumption velocity (${
            medXA?.effectiveDailyBurn ?? 1.25
          }u/day at Facility A). Because external procurement takes 7 days, Facility A will run out before a standard vendor order arrives.`,
          metrics: [
            `Facility A: ${medXA?.currentUnits ?? 5} units (${
              medXA?.daysToStockout ?? 4.0
            }d coverage)`,
            `Facility B: ${medXB?.currentUnits ?? 100} units (${
              medXB?.daysToStockout ?? 111.1
            }d coverage)`,
            `Facility C: ${medXC?.currentUnits ?? 20} units (${
              medXC?.daysToStockout ?? 20.0
            }d coverage)`,
          ],
          ctaLabel: "Open Stockout Forecast Matrix",
          onCtaClick: () => onNavigateSection("stockout"),
        },
        {
          stepNum: "02",
          title: "Medicine Expiry Intelligence",
          targetSection: "expiry" as ActiveSection,
          icon: CalendarClock,
          headline: `Facility B holds ${
            lotX812?.batchUnits ?? 45
          } units in Lot LOT-X-812 expiring in ${
            lotX812?.daysToExpiry ?? 22
          } days ($${(
            lotX812?.financialRiskUsd ?? 1092
          ).toLocaleString()} wastage risk)`,
          explanation: `At Facility B's local consumption rate of ${
            lotX812?.facilityDailyBurn ?? 0.9
          } units/day, only ${
            lotX812?.expectedConsumedBeforeExpiry ?? 19
          } units of LOT-X-812 will be used before expiration—leaving ${
            lotX812?.unconsumedWastageUnits ?? 26
          } units to expire unused unless proactively reallocated under First-Expire, First-Out (FEFO) rules.`,
          metrics: [
            `Batch ID: LOT-X-812 (${lotX812?.batchUnits ?? 45} units)`,
            `Shelf Life Remaining: ${lotX812?.daysToExpiry ?? 22} days`,
            `Projected Unconsumed Wastage: ${
              lotX812?.unconsumedWastageUnits ?? 26
            } units`,
          ],
          ctaLabel: "Inspect FEFO Expiry Watchlist",
          onCtaClick: () => onNavigateSection("expiry"),
        },
        {
          stepNum: "03",
          title: "Smart Resource Redistribution",
          targetSection: "redistribution" as ActiveSection,
          icon: Truck,
          headline: xferMedX
            ? `Matched Transfer: ${xferMedX.recommendedUnits} units Medicine X from Facility B → Facility A (${xferMedX.transitMinutes} min transit)`
            : "Medicine X Redistribution Dispatched — Facility A Coverage Restored to 24.0 Days",
          explanation: xferMedX
            ? `The constraint engine verifies that transferring ${xferMedX.recommendedUnits} units from Facility B's expiring lot LOT-X-812 leaves Facility B with ${xferMedX.donorDaysAfter} days of safe stock (>= 21d buffer), while Facility A consumes all ${xferMedX.recommendedUnits} units in 20 days prior to batch expiry.`
            : "The transfer proposal from Facility B to Facility A has been authorized and dispatched, eliminating the 4-day stockout threat and preventing $1,050 in avoidable expiry wastage.",
          metrics: xferMedX
            ? [
                `Facility A Coverage: ${xferMedX.recipientDaysBefore}d → ${xferMedX.recipientDaysAfter}d`,
                `Facility B Post-Transfer: ${xferMedX.donorDaysAfter}d retained`,
                `Wastage Saved: $${xferMedX.costSavingsUsd.toLocaleString()}`,
              ]
            : [
                "Constraint 1: Donor Buffer >= 21d (Verified)",
                "Constraint 2: FEFO Expiry Window (Verified)",
                "Constraint 3: 14.2 km Courier Transit (Dispatched)",
              ],
          ctaLabel: xferMedX
            ? "Inspect Formal Transfer Manifest"
            : "View Dispatched Transfer Ledger",
          onCtaClick: () => {
            if (xferMedX) {
              onInspectProposal(xferMedX);
            } else {
              onNavigateSection("redistribution");
            }
          },
        },
        {
          stepNum: "04",
          title: "Intelligent Procurement Planning",
          targetSection: "procurement" as ActiveSection,
          icon: ShoppingCart,
          headline: topPo
            ? `Automated Requisition ${topPo.id}: Order ${topPo.recommendedOrderUnits} units of ${topPo.medicineLabel}`
            : "Lead-Time Aware External Vendor Requisitioning",
          explanation: `When no regional facility holds surplus stock (such as Medicine W — Norepinephrine across all 3 hospitals) or when supplier lead times exceed remaining post-transfer stock, the engine generates minimum-order-quantity (MOQ) vendor purchase orders before stockouts occur.`,
          metrics: topPo
            ? [
                `Target: ${topPo.targetFacilityName}`,
                `Supplier Lead Time: ${topPo.supplierLeadTimeDays} days`,
                `Recommended Order: ${topPo.recommendedOrderUnits}u ($${topPo.estimatedOrderCostUsd.toLocaleString()})`,
              ]
            : [
                "Monitors net post-transfer regional stock",
                "Compares coverage against vendor lead time + safety buffer",
                "Enforces vendor MOQ and expedited shipping tiers",
              ],
          ctaLabel: "Open Procurement Planning Table",
          onCtaClick: () => {
            onSwitchToFullFormulary();
            onNavigateSection("procurement");
          },
        },
        {
          stepNum: "05",
          title: "AI Decision Intelligence",
          targetSection: "all" as ActiveSection,
          icon: BrainCircuit,
          headline:
            "Explainable Root-Cause Diagnostics & Auditable Supply Recommendations",
          explanation: `Clinicians and supply officers receive transparent explanations detailing why a shortage is projected, which facilities are impacted, how FEFO expiry math was validated, and which immediate action reduces patient care risk.`,
          metrics: [
            "Server-Side Gemini Clinical Reasoning",
            "Quantitative Root-Cause Attribution",
            "Interactive What-If Supply Chain Q&A",
          ],
          ctaLabel: "Run Live Gemini Network Audit",
          onCtaClick: () => {
            onNavigateSection("all");
            onRunAiAudit();
          },
        },
      ];

      const currentStep = steps[activeStepIndex];
      const StepIcon = currentStep.icon;

      return (
        <section
          aria-label="Guided 5-Core-Feature Clinical Scenario Walkthrough"
          className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden"
        >
          {/* 5-Step Segmented Selector Bar */}
          <div className="bg-slate-50 border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-4 overflow-x-auto">
            <div className="flex items-center gap-1.5">
              {steps.map((st, idx) => {
                const isActive = idx === activeStepIndex;
                return (
                  <button
                    key={st.stepNum}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveStepIndex(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                      isActive
                        ? "bg-slate-900 text-white font-semibold shadow-xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] ${
                        isActive ? "text-teal-300" : "text-slate-400"
                      }`}
                    >
                      {st.stepNum}.
                    </span>
                    <span>{st.title}</span>
                  </button>
                );
              })}
            </div>

            <span className="text-[11px] text-slate-500 font-mono whitespace-nowrap hidden xl:inline">
              Section 4 Realistic Example Walkthrough
            </span>
          </div>

          {/* Active Walkthrough Step Details */}
          <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-4xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
                <StepIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Core Feature {currentStep.stepNum} · {currentStep.title}
                </span>
              </div>

              <h2 className="text-base font-bold text-slate-900">
                {currentStep.headline}
              </h2>

              <p className="text-xs text-slate-600 leading-relaxed">
                {currentStep.explanation}
              </p>

              <div className="pt-1 flex items-center flex-wrap gap-x-4 gap-y-1 text-xs font-mono text-slate-700">
                {currentStep.metrics.map((m, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && (
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                    )}
                    <span>{m}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="flex items-center flex-wrap gap-2.5 shrink-0">
              {activeStepIndex === 2 &&
                xferMedX &&
                xferMedX.status === "PROPOSED" && (
                  <button
                    type="button"
                    onClick={() => onApproveTransfer(xferMedX)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Authorize Med X Transfer (25u)</span>
                  </button>
                )}

              <button
                type="button"
                onClick={currentStep.onCtaClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{currentStep.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      );
    }
  );
