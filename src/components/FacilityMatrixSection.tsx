/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cross-Facility Inventory Synchronization Matrix & Interactive What-If Simulator.
 */

import React from "react";
import { ArrowRight, CheckCircle2, Minus, Plus } from "lucide-react";
import {
  Facility,
  MedicineInfo,
  StockoutPrediction,
  StockRiskTier,
  ExpiryRiskItem,
  RedistributionProposal,
  ProcurementRecommendation,
} from "../types/supplyChain";

interface FacilityMatrixSectionProps {
  facilities: Facility[];
  visibleMedicines: MedicineInfo[];
  allPredictions: StockoutPrediction[];
  allExpiryRisks: ExpiryRiskItem[];
  allRedistributionProposals: RedistributionProposal[];
  allProcurements: ProcurementRecommendation[];
  onAdjustUnits: (facilityId: string, medicineId: string, delta: number) => void;
  onApproveTransfer: (proposal: RedistributionProposal) => void;
}

export const FacilityMatrixSection: React.FC<FacilityMatrixSectionProps> =
  React.memo(
    ({
      facilities,
      visibleMedicines,
      allPredictions,
      allExpiryRisks,
      allRedistributionProposals,
      allProcurements,
      onAdjustUnits,
      onApproveTransfer,
    }) => {
      return (
        <section
          aria-labelledby="matrix-section-heading"
          className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs font-medium text-teal-700 mb-1">
                Multi-Facility Inventory & Consumption Synchronization Matrix
              </div>
              <h2
                id="matrix-section-heading"
                className="text-lg font-bold text-slate-900"
              >
                Cross-Facility Stock Visibility & Interactive What-If Simulator
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Compare stock levels across Facility A, Facility B, and Facility C side-by-side. Adjust unit counts with +/- controls to test real-time AI shortage and redistribution triggers.
              </p>
            </div>
            <div className="text-xs text-slate-500 flex items-center flex-wrap gap-2 shrink-0">
              <span className="text-red-700 font-semibold">
                Critical (&le; 7d)
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 font-semibold">
                Warning (8–14d)
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-700 font-medium">
                Optimal (15–44d)
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-teal-700 font-semibold">
                Surplus (&ge; 45d)
              </span>
            </div>
          </div>

          <div className="overflow-x-auto mt-4">
            <table
              aria-label="Cross-Facility Medicine Inventory and Stockout Matrix"
              className="w-full text-left border-collapse"
            >
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th scope="col" className="py-3 pr-4">
                    Medicine & Clinical Specification
                  </th>
                  {facilities.map((fac) => (
                    <th key={fac.id} scope="col" className="py-3 px-4">
                      <div className="font-bold text-slate-900">{fac.code}</div>
                      <div className="font-normal text-slate-500 text-[11px]">
                        {fac.name.split("—")[1]?.trim()}
                      </div>
                    </th>
                  ))}
                  <th scope="col" className="py-3 pl-4">
                    AI Network Coordination Verdict
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {visibleMedicines.map((med) => {
                  const medProposal = allRedistributionProposals.find(
                    (p) => p.medicineId === med.id
                  );
                  const medPo = allProcurements.find(
                    (p) => p.medicineId === med.id
                  );

                  return (
                    <tr
                      key={med.id}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-4 pr-4 align-top">
                        <div className="font-bold text-slate-900 text-sm">
                          {med.benchmarkLabel}
                        </div>
                        <div className="font-medium text-slate-700 mt-0.5">
                          {med.clinicalName}
                        </div>
                        <div className="text-slate-500 mt-1">
                          {med.therapeuticClass} · Lead time:{" "}
                          <span className="font-mono font-semibold text-slate-700">
                            {med.supplierLeadTimeDays}d
                          </span>
                        </div>
                      </td>

                      {facilities.map((fac) => {
                        const pred = allPredictions.find(
                          (p) =>
                            p.facilityId === fac.id && p.medicineId === med.id
                        );
                        if (!pred) {
                          return (
                            <td
                              key={fac.id}
                              className="py-4 px-4 align-top min-w-[190px]"
                            />
                          );
                        }
                        const expRisk = allExpiryRisks.find(
                          (e) =>
                            e.facilityId === fac.id &&
                            e.medicineId === med.id &&
                            e.unconsumedWastageUnits > 0
                        );

                        const statusColor =
                          pred.riskTier === StockRiskTier.CRITICAL
                            ? "text-red-700 font-semibold"
                            : pred.riskTier === StockRiskTier.WARNING
                            ? "text-amber-700 font-semibold"
                            : pred.riskTier === StockRiskTier.SURPLUS
                            ? "text-teal-700 font-semibold"
                            : "text-slate-700 font-medium";

                        const barStrokeHex =
                          pred.riskTier === StockRiskTier.CRITICAL
                            ? "#DC2626"
                            : pred.riskTier === StockRiskTier.WARNING
                            ? "#F59E0B"
                            : pred.riskTier === StockRiskTier.SURPLUS
                            ? "#0D9488"
                            : "#334155";

                        const barPct = Math.min(
                          100,
                          Math.max(
                            6,
                            Math.round((pred.daysToStockout / 45) * 100)
                          )
                        );

                        const sparkFillHex =
                          pred.riskTier === StockRiskTier.CRITICAL
                            ? "#F87171"
                            : pred.riskTier === StockRiskTier.SURPLUS
                            ? "#14B8A6"
                            : "#94A3B8";

                        return (
                          <td
                            key={fac.id}
                            className="py-4 px-4 align-top min-w-[190px]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                                  {pred.currentUnits}
                                </span>{" "}
                                <span className="text-slate-500">units</span>
                              </div>

                              {/* Accessible Interactive Unit Adjustment Controls */}
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onAdjustUnits(fac.id, med.id, -5)
                                  }
                                  aria-label={`Decrease ${med.benchmarkLabel} inventory at ${fac.code} by 5 units`}
                                  className="w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-700 transition-transform cursor-pointer"
                                >
                                  <Minus
                                    className="w-3 h-3"
                                    aria-hidden="true"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onAdjustUnits(fac.id, med.id, 5)
                                  }
                                  aria-label={`Increase ${med.benchmarkLabel} inventory at ${fac.code} by 5 units`}
                                  className="w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-700 transition-transform cursor-pointer"
                                >
                                  <Plus
                                    className="w-3 h-3"
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                            </div>

                            {/* Precision Coverage Horizon Gauge Bar (Pure SVG) */}
                            <svg
                              viewBox="0 0 100 6"
                              preserveAspectRatio="none"
                              aria-hidden="true"
                              className="mt-2 w-full h-1.5 rounded-full overflow-hidden block"
                            >
                              <rect
                                x="0"
                                y="0"
                                width="100"
                                height="6"
                                rx="3"
                                fill="#F1F5F9"
                              />
                              <rect
                                x="0"
                                y="0"
                                width={barPct}
                                height="6"
                                rx="3"
                                fill={barStrokeHex}
                              />
                            </svg>

                            <div className="mt-1.5 flex items-center justify-between gap-1.5 font-mono tabular-nums">
                              <span className={statusColor}>
                                {pred.daysToStockout}d left
                              </span>
                              <span className="text-slate-500">
                                {pred.effectiveDailyBurn}/day
                              </span>
                            </div>

                            <div className="mt-1 flex items-center justify-between gap-2">
                              <span className="text-[11px] text-slate-500">
                                Status:{" "}
                                <span className={statusColor}>
                                  {pred.riskTier}
                                </span>
                              </span>

                              {/* 14-Day Historical Burn Sparkline Bars (Pure SVG) */}
                              <svg
                                width="44"
                                height="12"
                                viewBox="0 0 44 12"
                                role="img"
                                aria-label={`14-day consumption trend for ${med.benchmarkLabel} at ${fac.code}, averaging ${pred.effectiveDailyBurn} units per day`}
                                className="shrink-0"
                              >
                                {pred.historical14DayBurn
                                  .slice(-8)
                                  .map((val, i) => {
                                    const barH = Math.min(
                                      12,
                                      Math.max(3, Math.round((val / 3.0) * 12))
                                    );
                                    return (
                                      <rect
                                        key={i}
                                        x={i * 5.5}
                                        y={12 - barH}
                                        width="3.8"
                                        height={barH}
                                        rx="1"
                                        fill={sparkFillHex}
                                      />
                                    );
                                  })}
                              </svg>
                            </div>

                            {expRisk && (
                              <div className="mt-1.5 text-[11px] text-amber-800 font-medium">
                                Lot {expRisk.batchId}:{" "}
                                {expRisk.unconsumedWastageUnits}u expire in{" "}
                                {expRisk.daysToExpiry}d
                              </div>
                            )}
                          </td>
                        );
                      })}

                      <td className="py-4 pl-4 align-top max-w-xs">
                        {medProposal ? (
                          <div className="space-y-2">
                            <div className="text-slate-800 leading-relaxed">
                              <span className="font-semibold text-teal-800">
                                Redistribution Match:
                              </span>{" "}
                              Transfer{" "}
                              <span className="font-mono font-semibold">
                                {medProposal.recommendedUnits} units
                              </span>{" "}
                              from{" "}
                              <span className="font-semibold">
                                {medProposal.fromFacilityShort}
                              </span>{" "}
                              to{" "}
                              <span className="font-semibold">
                                {medProposal.toFacilityShort}
                              </span>{" "}
                              ({medProposal.transitMinutes} min transit).
                            </div>
                            {medProposal.status === "PROPOSED" ? (
                              <button
                                type="button"
                                onClick={() => onApproveTransfer(medProposal)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 active:scale-[0.98] rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <span>Authorize Transfer</span>
                                <ArrowRight
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                              </button>
                            ) : (
                              <div className="text-teal-700 font-semibold flex items-center gap-1">
                                <CheckCircle2
                                  className="w-3.5 h-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>
                                  Dispatched ({medProposal.approvedTimestamp})
                                </span>
                              </div>
                            )}
                          </div>
                        ) : medPo ? (
                          <div className="space-y-1.5">
                            <div className="text-amber-900 leading-relaxed">
                              <span className="font-semibold">
                                No Regional Surplus:
                              </span>{" "}
                              External vendor PO required (
                              {medPo.recommendedOrderUnits} units from{" "}
                              {medPo.preferredSupplier}).
                            </div>
                          </div>
                        ) : (
                          <div className="text-slate-600">
                            Network balanced across all 3 facilities.
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      );
    }
  );
