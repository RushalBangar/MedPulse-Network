/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Core Feature 01 (Predictive Stockout Intelligence) & Core Feature 02 (Medicine Expiry Intelligence).
 */

import React from "react";
import {
  StockoutPrediction,
  StockRiskTier,
  ExpiryRiskItem,
} from "../types/supplyChain";

interface StockoutAndExpirySectionProps {
  activeSection: "all" | "stockout" | "expiry" | "redistribution" | "procurement";
  visiblePredictions: StockoutPrediction[];
  visibleExpiryRisks: ExpiryRiskItem[];
}

export const StockoutAndExpirySection: React.FC<StockoutAndExpirySectionProps> =
  React.memo(({ activeSection, visiblePredictions, visibleExpiryRisks }) => {
    const showStockout =
      activeSection === "all" || activeSection === "stockout";
    const showExpiry = activeSection === "all" || activeSection === "expiry";

    if (!showStockout && !showExpiry) return null;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Core Feature 01: Predictive Stockout Intelligence */}
        {showStockout && (
          <section
            aria-labelledby="stockout-section-heading"
            className={`${
              activeSection === "stockout" ? "lg:col-span-12" : "lg:col-span-6"
            } bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between`}
          >
            <div>
              <div className="pb-4 border-b border-slate-200">
                <div className="text-xs font-medium text-teal-700 mb-1">
                  Core Feature 01 · Predictive Stockout Intelligence
                </div>
                <h2
                  id="stockout-section-heading"
                  className="text-lg font-bold text-slate-900"
                >
                  Depletion Horizon & 14-Day Demand Forecast
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Predicts exact stockout dates from historical daily burn velocity and current unit counts.
                </p>
              </div>

              <div className="overflow-x-auto mt-4">
                <table
                  aria-label="Predictive Stockout Forecast Table"
                  className="w-full text-left border-collapse text-xs"
                >
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th scope="col" className="py-2.5 pr-3">
                        Facility & Medicine
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-right">
                        Stock
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-right">
                        Burn/Day
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-right">
                        14d Forecast
                      </th>
                      <th scope="col" className="py-2.5 pl-3 text-right">
                        Days to Stockout
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {[...visiblePredictions]
                      .sort((a, b) => a.daysToStockout - b.daysToStockout)
                      .map((pred) => {
                        const riskColor =
                          pred.riskTier === StockRiskTier.CRITICAL
                            ? "text-red-700 font-bold"
                            : pred.riskTier === StockRiskTier.WARNING
                            ? "text-amber-700 font-semibold"
                            : pred.riskTier === StockRiskTier.SURPLUS
                            ? "text-teal-700 font-semibold"
                            : "text-slate-700";

                        return (
                          <tr
                            key={`${pred.facilityId}-${pred.medicineId}`}
                            className="hover:bg-slate-50"
                          >
                            <td className="py-3 pr-3">
                              <div className="font-semibold text-slate-900">
                                {pred.facilityShortName} · {pred.medicineLabel}
                              </div>
                              <div className="text-slate-500 text-[11px]">
                                {pred.clinicalName} · Depletes{" "}
                                {pred.predictedStockoutDate}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                              {pred.currentUnits}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                              {pred.effectiveDailyBurn}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                              {pred.demand14DayForecast}u
                            </td>
                            <td
                              className={`py-3 pl-3 text-right font-mono tabular-nums ${riskColor}`}
                            >
                              {pred.daysToStockout}d ({pred.riskTier})
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Core Feature 02: Medicine Expiry Intelligence */}
        {showExpiry && (
          <section
            aria-labelledby="expiry-section-heading"
            className={`${
              activeSection === "expiry" ? "lg:col-span-12" : "lg:col-span-6"
            } bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between`}
          >
            <div>
              <div className="pb-4 border-b border-slate-200">
                <div className="text-xs font-medium text-teal-700 mb-1">
                  Core Feature 02 · Medicine Expiry Intelligence (FEFO)
                </div>
                <h2
                  id="expiry-section-heading"
                  className="text-lg font-bold text-slate-900"
                >
                  Batch Expiry Horizon & Avoidable Wastage Analysis
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Flags medicine batches whose remaining shelf life is shorter than local consumption time.
                </p>
              </div>

              <div className="overflow-x-auto mt-4">
                <table
                  aria-label="Medicine Batch Expiry and Wastage Analysis Table"
                  className="w-full text-left border-collapse text-xs"
                >
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th scope="col" className="py-2.5 pr-3">
                        Batch & Facility
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-right">
                        Lot Units
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-right">
                        Expires In
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-right">
                        Unconsumed Risk
                      </th>
                      <th scope="col" className="py-2.5 pl-3">
                        Recommended Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {visibleExpiryRisks.slice(0, 10).map((exp) => {
                      const wastageHighlight =
                        exp.unconsumedWastageUnits > 0
                          ? "text-amber-800 font-bold"
                          : "text-slate-500";

                      return (
                        <tr key={exp.id} className="hover:bg-slate-50">
                          <td className="py-3 pr-3">
                            <div className="font-semibold text-slate-900">
                              {exp.medicineLabel} ·{" "}
                              <span className="font-mono">{exp.batchId}</span>
                            </div>
                            <div className="text-slate-500 text-[11px]">
                              {exp.facilityShortName} · Exp: {exp.expiryDateStr}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                            {exp.batchUnits}
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono tabular-nums ${
                              exp.daysToExpiry <= 21
                                ? "text-amber-700 font-semibold"
                                : "text-slate-600"
                            }`}
                          >
                            {exp.daysToExpiry}d
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono tabular-nums ${wastageHighlight}`}
                          >
                            {exp.unconsumedWastageUnits}u ($
                            {exp.financialRiskUsd.toLocaleString()})
                          </td>
                          <td className="py-3 pl-3 text-slate-600 max-w-[220px]">
                            {exp.unconsumedWastageUnits > 0
                              ? `Reallocate ${exp.unconsumedWastageUnits}u before ${exp.expiryDateStr}`
                              : "Standard FEFO rotation"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </div>
    );
  });
