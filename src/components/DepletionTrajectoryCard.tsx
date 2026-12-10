/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 24-Day Stock Depletion Trajectory Simulator & Corridor Telemetry Inspector.
 */

import React, { useMemo } from "react";
import { CheckCircle2, FileCheck2, TrendingUp } from "lucide-react";
import {
  StockoutPrediction,
  RedistributionProposal,
} from "../types/supplyChain";

interface DepletionTrajectoryCardProps {
  activeProposal: RedistributionProposal | null;
  predictions: StockoutPrediction[];
  onApproveTransfer: (proposal: RedistributionProposal) => void;
}

export const DepletionTrajectoryCard: React.FC<DepletionTrajectoryCardProps> =
  React.memo(({ activeProposal, predictions, onApproveTransfer }) => {
    const trajectoryPoints = useMemo(() => {
      if (!activeProposal) return null;
      const recipientPred = predictions.find(
        (p) =>
          p.facilityId === activeProposal.toFacilityId &&
          p.medicineId === activeProposal.medicineId
      );
      if (!recipientPred) return null;

      const burn = recipientPred.effectiveDailyBurn;
      const startBefore = activeProposal.recipientCurrentUnits;
      const startAfter =
        activeProposal.status === "APPROVED_DISPATCHED"
          ? startBefore
          : startBefore + activeProposal.recommendedUnits;
      const rawBeforeStart =
        activeProposal.status === "APPROVED_DISPATCHED"
          ? Math.max(0, startBefore - activeProposal.recommendedUnits)
          : startBefore;

      const maxUnits = Math.max(startAfter, 40);
      const chartW = 360;
      const chartH = 120;
      const daysHorizon = 24;

      const toX = (day: number) =>
        Math.round(28 + (day / daysHorizon) * (chartW - 44));
      const toY = (units: number) =>
        Math.round(
          chartH - 20 - (Math.max(0, units) / maxUnits) * (chartH - 34)
        );

      const beforePts: string[] = [];
      const afterPts: string[] = [];

      for (let d = 0; d <= daysHorizon; d += 2) {
        const uBefore = Math.max(0, rawBeforeStart - burn * d);
        const uAfter = Math.max(0, startAfter - burn * d);
        beforePts.push(`${toX(d)},${toY(uBefore)}`);
        afterPts.push(`${toX(d)},${toY(uAfter)}`);
      }

      const safetyUnits = burn * 14;
      const safetyY = toY(safetyUnits);

      return {
        beforePolyline: beforePts.join(" "),
        afterPolyline: afterPts.join(" "),
        safetyY,
        burn,
        stockoutX: toX(
          Math.min(daysHorizon, activeProposal.recipientDaysBefore)
        ),
        stockoutY: toY(0),
      };
    }, [activeProposal, predictions]);

    if (!activeProposal || !trajectoryPoints) {
      return (
        <div className="py-12 text-center space-y-2">
          <TrendingUp
            className="w-7 h-7 text-teal-700 mx-auto"
            aria-hidden="true"
          />
          <div className="text-sm font-semibold text-slate-900">
            Regional Supply Corridors Balanced
          </div>
          <p className="text-xs text-slate-500">
            All hospital facilities currently exceed their 14-day safety stock
            thresholds.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-teal-700">
              24-Day Stock Depletion Trajectory Simulation
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              {activeProposal.toFacilityShort} · {activeProposal.medicineLabel}{" "}
              ({activeProposal.clinicalName})
            </h3>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-700 shrink-0">
            Burn: {trajectoryPoints.burn}u/day
          </span>
        </div>

        {/* SVG Before vs After Stock Depletion Curve */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <svg
            viewBox="0 0 360 125"
            role="img"
            aria-label={`Depletion curve showing stock extending from ${activeProposal.recipientDaysBefore} days to ${activeProposal.recipientDaysAfter} days after transferring ${activeProposal.recommendedUnits} units`}
            className="w-full h-auto overflow-visible"
          >
            {/* 14-Day Safety Threshold Line */}
            <line
              x1="28"
              y1={trajectoryPoints.safetyY}
              x2="344"
              y2={trajectoryPoints.safetyY}
              stroke="#94A3B8"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x="342"
              y={trajectoryPoints.safetyY - 4}
              textAnchor="end"
              fill="#64748B"
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
            >
              14d Safety Buffer
            </text>

            {/* X and Y Axes */}
            <line
              x1="28"
              y1="12"
              x2="28"
              y2="100"
              stroke="#CBD5E1"
              strokeWidth="1"
            />
            <line
              x1="28"
              y1="100"
              x2="344"
              y2="100"
              stroke="#CBD5E1"
              strokeWidth="1"
            />

            {/* Baseline Depletion Curve (Without Transfer) */}
            <polyline
              fill="none"
              stroke="#DC2626"
              strokeWidth="2"
              strokeDasharray="4 3"
              points={trajectoryPoints.beforePolyline}
            />

            {/* Post-Redistribution Curve (With Transfer) */}
            <polyline
              fill="none"
              stroke="#0F766E"
              strokeWidth="2.5"
              points={trajectoryPoints.afterPolyline}
            />

            {/* Critical Stockout Marker on Baseline */}
            <circle
              cx={trajectoryPoints.stockoutX}
              cy={trajectoryPoints.stockoutY}
              r="3.5"
              fill="#DC2626"
            />
            <text
              x={trajectoryPoints.stockoutX + 6}
              y={trajectoryPoints.stockoutY - 6}
              fill="#B91C1C"
              fontSize="8.5"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              Baseline Stockout ({activeProposal.recipientDaysBefore}d)
            </text>

            {/* Axis Labels */}
            <text
              x="28"
              y="114"
              fill="#64748B"
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
            >
              Day 0 (Now)
            </text>
            <text
              x="186"
              y="114"
              textAnchor="middle"
              fill="#64748B"
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
            >
              Day 12
            </text>
            <text
              x="344"
              y="114"
              textAnchor="end"
              fill="#64748B"
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
            >
              Day 24
            </text>
          </svg>

          <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2 border-t border-slate-200/80 mt-1">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-red-600 inline-block" />
                <span>
                  Without Transfer ({activeProposal.recipientDaysBefore}d)
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-teal-700 inline-block" />
                <span>
                  Post-Redistribution ({activeProposal.recipientDaysAfter}d)
                </span>
              </span>
            </div>
            <span className="font-mono font-semibold text-teal-800">
              +${activeProposal.costSavingsUsd.toLocaleString()} saved
            </span>
          </div>
        </div>

        {/* Corridor Logistics Breakdown */}
        <div className="grid grid-cols-3 gap-2.5 text-xs">
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-slate-500 text-[11px]">Donor Lot</div>
            <div className="font-mono font-semibold text-slate-900 mt-0.5">
              {activeProposal.sourceBatchId}
            </div>
            <div className="text-[11px] text-amber-700">
              Exp: {activeProposal.sourceBatchExpiryDays}d
            </div>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-slate-500 text-[11px]">Courier ETA</div>
            <div className="font-mono font-semibold text-slate-900 mt-0.5">
              {activeProposal.transitMinutes} mins
            </div>
            <div className="text-[11px] text-slate-500">
              {activeProposal.distanceKm} km direct
            </div>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-slate-500 text-[11px]">Donor Retention</div>
            <div className="font-mono font-semibold text-slate-900 mt-0.5">
              {activeProposal.donorDaysAfter} days
            </div>
            <div className="text-[11px] text-teal-700">
              &ge; 21d buffer OK
            </div>
          </div>
        </div>

        <div className="pt-1">
          {activeProposal.status === "PROPOSED" ? (
            <button
              type="button"
              onClick={() => onApproveTransfer(activeProposal)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer shadow-xs"
            >
              <FileCheck2 className="w-4 h-4" aria-hidden="true" />
              <span>
                Authorize & Dispatch {activeProposal.recommendedUnits} Units (
                {activeProposal.fromFacilityShort} &rarr;{" "}
                {activeProposal.toFacilityShort})
              </span>
            </button>
          ) : (
            <div className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg">
              <CheckCircle2
                className="w-4 h-4 text-teal-700"
                aria-hidden="true"
              />
              <span>
                Transfer Dispatched at {activeProposal.approvedTimestamp}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  });
