/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Core Feature 04: Intelligent Procurement Planning Module.
 */

import React from "react";
import { ProcurementRecommendation } from "../types/supplyChain";

interface ProcurementSectionProps {
  visibleProcurements: ProcurementRecommendation[];
  formularyScope: "benchmark" | "full";
  issuedPos: Record<string, string>;
  onSwitchToFullFormulary: () => void;
  onIssuePo: (po: ProcurementRecommendation) => void;
}

export const ProcurementSection: React.FC<ProcurementSectionProps> = React.memo(
  ({
    visibleProcurements,
    formularyScope,
    issuedPos,
    onSwitchToFullFormulary,
    onIssuePo,
  }) => {
    return (
      <section
        aria-labelledby="procurement-section-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-teal-700 mb-1">
              Core Feature 04 · Intelligent Procurement Planning
            </div>
            <h2
              id="procurement-section-heading"
              className="text-lg font-bold text-slate-900"
            >
              Lead-Time Aware External Purchase Requisitions
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Generates automated vendor purchase orders when aggregate regional stock or post-transfer coverage drops below supplier replenishment lead time plus safety stock.
            </p>
          </div>
          {formularyScope === "benchmark" && (
            <button
              type="button"
              onClick={onSwitchToFullFormulary}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Full Formulary (Includes Network-Wide Low Stock Medicine W)
            </button>
          )}
        </div>

        {visibleProcurements.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <div className="text-sm font-semibold text-slate-900">
              No External Vendor Requisitions Required for Current Scope
            </div>
            <p className="text-xs text-slate-500 max-w-lg mx-auto">
              All shortages in the 3-Medicine Benchmark can be resolved immediately via inter-facility redistribution. Switch to{" "}
              <strong>Full Hospital Formulary</strong> or{" "}
              <strong>ICU Surge (+35%)</strong> to inspect external procurement triggers.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto mt-4">
            <table
              aria-label="Intelligent Procurement Recommendations Table"
              className="w-full text-left border-collapse text-xs"
            >
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th scope="col" className="py-3 pr-4">
                    Requisition ID & Medicine
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Target Facility
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Post-Transfer Coverage
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Vendor Lead Time
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Recommended Order
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Trigger Rationale
                  </th>
                  <th scope="col" className="py-3 pl-4 text-right">
                    Authorization
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {visibleProcurements.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50">
                    <td className="py-3.5 pr-4">
                      <div className="font-mono font-semibold text-slate-900">
                        {po.id}
                      </div>
                      <div className="font-semibold text-slate-800 mt-0.5">
                        {po.medicineLabel} ({po.clinicalName})
                      </div>
                      <div className="text-slate-500 text-[11px]">
                        Supplier: {po.preferredSupplier}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {po.targetFacilityName}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-red-700">
                      {po.daysToStockoutPostTransfer}d
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {po.supplierLeadTimeDays}d
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      <div className="font-bold text-slate-900">
                        {po.recommendedOrderUnits} units
                      </div>
                      <div className="text-slate-500 text-[11px]">
                        Est. ${po.estimatedOrderCostUsd.toLocaleString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs leading-relaxed">
                      {po.orderTriggerReason}
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      {po.status === "RECOMMENDED" ? (
                        <button
                          type="button"
                          onClick={() => onIssuePo(po)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Issue Purchase Order
                        </button>
                      ) : (
                        <span className="font-semibold text-teal-700 whitespace-nowrap">
                          PO Issued ({issuedPos[po.id]})
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }
);
