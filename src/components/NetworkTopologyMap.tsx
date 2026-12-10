/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Interactive Regional Hospital Supply Corridor & Depletion Trajectory Canvas.
 * Visualizes the 3 healthcare facilities, courier logistics corridors, active stock
 * redistribution flows, and delegates 24-day depletion simulation to DepletionTrajectoryCard.
 */

import React, { useState, useMemo } from "react";
import { Compass } from "lucide-react";
import {
  Facility,
  StockoutPrediction,
  StockRiskTier,
  RedistributionProposal,
} from "../types/supplyChain";
import { DepletionTrajectoryCard } from "./DepletionTrajectoryCard";

interface NetworkTopologyMapProps {
  facilities: Facility[];
  predictions: StockoutPrediction[];
  proposals: RedistributionProposal[];
  selectedFacilityFilter: string;
  onSelectFacility: (facilityId: string) => void;
  onApproveTransfer: (proposal: RedistributionProposal) => void;
}

interface NodePosition {
  id: string;
  x: number;
  y: number;
  districtTag: string;
}

const NODE_COORDS: Record<string, NodePosition> = {
  "FAC-A": {
    id: "FAC-A",
    x: 165,
    y: 230,
    districtTag: "Downtown Clinical Sector",
  },
  "FAC-B": {
    id: "FAC-B",
    x: 340,
    y: 78,
    districtTag: "Northgate Medical Corridor",
  },
  "FAC-C": {
    id: "FAC-C",
    x: 515,
    y: 230,
    districtTag: "Eastside Healthcare Campus",
  },
};

export const NetworkTopologyMap: React.FC<NetworkTopologyMapProps> = React.memo(
  ({
    facilities,
    predictions,
    proposals,
    selectedFacilityFilter,
    onSelectFacility,
    onApproveTransfer,
  }) => {
    const [selectedProposalId, setSelectedProposalId] = useState<string | null>(
      null
    );

    const activeProposal = useMemo(() => {
      if (selectedProposalId) {
        const found = proposals.find((p) => p.id === selectedProposalId);
        if (found) return found;
      }
      return (
        proposals.find((p) => p.status === "PROPOSED") || proposals[0] || null
      );
    }, [proposals, selectedProposalId]);

    return (
      <section
        aria-labelledby="topology-section-heading"
        className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-0.5">
              <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Regional Logistics Topology & Predictive Depletion Curve</span>
            </div>
            <h2
              id="topology-section-heading"
              className="text-lg font-bold text-slate-900"
            >
              Inter-Facility Supply Corridors & Real-Time Redistribution Vectors
            </h2>
          </div>

          <div className="flex items-center flex-wrap gap-3 text-xs text-slate-600">
            <span>Select a corridor or hospital node to inspect transfer math</span>
            {selectedFacilityFilter !== "ALL" && (
              <button
                type="button"
                onClick={() => onSelectFacility("ALL")}
                className="font-semibold text-teal-700 hover:text-teal-900 underline underline-offset-2 cursor-pointer"
              >
                Show All Facilities
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left 7 Columns: Precision Vector Cartographic Corridor Map */}
          <div className="lg:col-span-7 p-5 bg-slate-950 text-slate-100 relative flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="font-mono">
                REGIONAL TELEMETRY CORRIDOR · 3 ACUTE FACILITIES
              </span>
              <span className="font-mono text-teal-400">
                COURIER RADIUS: 14.2 – 19.8 KM
              </span>
            </div>

            <div className="w-full overflow-hidden rounded-lg border border-slate-800/90 bg-[#0B1120]">
              <svg
                viewBox="0 0 680 310"
                role="img"
                aria-label="Interactive regional hospital network map showing Facility A, Facility B, and Facility C supply corridors"
                className="w-full h-auto block select-none"
              >
                <defs>
                  <pattern
                    id="clinical-grid"
                    width="34"
                    height="34"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 34 0 L 0 0 0 34"
                      fill="none"
                      stroke="#1E293B"
                      strokeWidth="0.75"
                    />
                  </pattern>
                  <marker
                    id="arrow-teal"
                    viewBox="0 0 10 10"
                    refX="7"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#2DD4BF" />
                  </marker>
                </defs>

                {/* Cartographic Grid Background */}
                <rect width="680" height="310" fill="url(#clinical-grid)" />

                {/* Subtle Topographic Sector Rings */}
                <circle
                  cx="340"
                  cy="175"
                  r="125"
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <circle
                  cx="340"
                  cy="175"
                  r="195"
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="0.75"
                />

                {/* Base Static Transit Corridors */}
                {[
                  {
                    from: "FAC-B",
                    to: "FAC-A",
                    label: "14.2 km · 24m",
                    mx: 222,
                    my: 138,
                  },
                  {
                    from: "FAC-B",
                    to: "FAC-C",
                    label: "16.5 km · 28m",
                    mx: 458,
                    my: 138,
                  },
                  {
                    from: "FAC-A",
                    to: "FAC-C",
                    label: "19.8 km · 32m",
                    mx: 340,
                    my: 248,
                  },
                ].map((corridor, idx) => {
                  const p1 = NODE_COORDS[corridor.from];
                  const p2 = NODE_COORDS[corridor.to];
                  return (
                    <g key={idx}>
                      <line
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="#334155"
                        strokeWidth="2"
                      />
                      <rect
                        x={corridor.mx - 42}
                        y={corridor.my - 10}
                        width="84"
                        height="18"
                        rx="4"
                        fill="#0F172A"
                        stroke="#334155"
                        strokeWidth="1"
                      />
                      <text
                        x={corridor.mx}
                        y={corridor.my + 2}
                        textAnchor="middle"
                        fill="#94A3B8"
                        fontSize="9.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {corridor.label}
                      </text>
                    </g>
                  );
                })}

                {/* Active Redistribution Vector Arrows */}
                {proposals.map((prop, index) => {
                  const fromNode = NODE_COORDS[prop.fromFacilityId];
                  const toNode = NODE_COORDS[prop.toFacilityId];
                  if (!fromNode || !toNode) return null;

                  const isSelected = activeProposal?.id === prop.id;
                  const dx = toNode.x - fromNode.x;
                  const dy = toNode.y - fromNode.y;
                  const len = Math.sqrt(dx * dx + dy * dy);
                  const offsetPad = 48;
                  const startX = fromNode.x + (dx / len) * offsetPad;
                  const startY = fromNode.y + (dy / len) * offsetPad;
                  const endX = toNode.x - (dx / len) * offsetPad;
                  const endY = toNode.y - (dy / len) * offsetPad;

                  const normalX = (-dy / len) * (index % 2 === 0 ? 18 : -18);
                  const normalY = (dx / len) * (index % 2 === 0 ? 18 : -18);
                  const ctrlX = (startX + endX) / 2 + normalX;
                  const ctrlY = (startY + endY) / 2 + normalY;

                  const pathData = `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;

                  return (
                    <g
                      key={prop.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select transfer corridor ${prop.medicineLabel} from ${prop.fromFacilityShort} to ${prop.toFacilityShort}, ${prop.recommendedUnits} units`}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedProposalId(prop.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedProposalId(prop.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <path
                        d={pathData}
                        fill="none"
                        stroke={isSelected ? "#14B8A6" : "#0D9488"}
                        strokeWidth={isSelected ? "3" : "2"}
                        strokeOpacity={isSelected ? "1" : "0.75"}
                        markerEnd="url(#arrow-teal)"
                        className="animate-courier-flow"
                      />
                      <rect
                        x={ctrlX - 48}
                        y={ctrlY - 11}
                        width="96"
                        height="20"
                        rx="4"
                        fill={isSelected ? "#0F766E" : "#111827"}
                        stroke={isSelected ? "#2DD4BF" : "#0D9488"}
                        strokeWidth="1.2"
                      />
                      <text
                        x={ctrlX}
                        y={ctrlY + 2}
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize="9.5"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {prop.medicineLabel}: +{prop.recommendedUnits}u
                      </text>
                    </g>
                  );
                })}

                {/* Facility Hospital Nodes */}
                {facilities.map((fac) => {
                  const pos = NODE_COORDS[fac.id];
                  const facPreds = predictions.filter(
                    (p) => p.facilityId === fac.id
                  );
                  const criticalCount = facPreds.filter(
                    (p) => p.riskTier === StockRiskTier.CRITICAL
                  ).length;
                  const surplusCount = facPreds.filter(
                    (p) => p.riskTier === StockRiskTier.SURPLUS
                  ).length;
                  const isFocused = selectedFacilityFilter === fac.id;

                  const borderColor =
                    criticalCount > 0
                      ? "#EF4444"
                      : surplusCount > 0
                      ? "#14B8A6"
                      : "#64748B";

                  return (
                    <g
                      key={fac.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Filter by ${fac.name} (${fac.beds} beds, ${
                        criticalCount > 0
                          ? `${criticalCount} critical stockout alert`
                          : "buffer nominal"
                      })`}
                      aria-pressed={isFocused}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      onClick={() =>
                        onSelectFacility(isFocused ? "ALL" : fac.id)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectFacility(isFocused ? "ALL" : fac.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <rect
                        x="-78"
                        y="-36"
                        width="156"
                        height="72"
                        rx="10"
                        fill={isFocused ? "#1E293B" : "#0F172A"}
                        stroke={isFocused ? "#38BDF8" : borderColor}
                        strokeWidth={isFocused ? "2.2" : "1.5"}
                      />

                      <text
                        x="-66"
                        y="-16"
                        fill="#F8FAFC"
                        fontSize="11.5"
                        fontWeight="700"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {fac.shortName}
                      </text>

                      <text
                        x="-66"
                        y="-2"
                        fill="#94A3B8"
                        fontSize="9"
                        fontFamily="Public Sans, sans-serif"
                      >
                        {fac.beds} Beds ·{" "}
                        {criticalCount > 0
                          ? `${criticalCount} Critical Alert`
                          : "Buffer Nominal"}
                      </text>

                      {facPreds.slice(0, 3).map((fp, idx) => {
                        const offsetX = -66 + idx * 46;
                        const pillColor =
                          fp.riskTier === StockRiskTier.CRITICAL
                            ? "#991B1B"
                            : fp.riskTier === StockRiskTier.SURPLUS
                            ? "#115E59"
                            : "#1E293B";
                        const textColor =
                          fp.riskTier === StockRiskTier.CRITICAL
                            ? "#FCA5A5"
                            : fp.riskTier === StockRiskTier.SURPLUS
                            ? "#5EEAD4"
                            : "#CBD5E1";

                        return (
                          <g
                            key={fp.medicineId}
                            transform={`translate(${offsetX}, 8)`}
                          >
                            <rect
                              width="42"
                              height="18"
                              rx="3"
                              fill={pillColor}
                            />
                            <text
                              x="21"
                              y="12"
                              textAnchor="middle"
                              fill={textColor}
                              fontSize="8.5"
                              fontWeight="600"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {fp.medicineLabel.replace("Medicine ", "")}:
                              {fp.currentUnits}u
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Interactive Corridor Selector Bar */}
            <div className="mt-3 flex items-center flex-wrap gap-2">
              <span className="text-[11px] text-slate-400 font-medium">
                Active Corridor Vectors:
              </span>
              {proposals.map((prop) => {
                const isSelected = activeProposal?.id === prop.id;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedProposalId(prop.id)}
                    className={`px-2.5 py-1 rounded text-xs font-mono transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-teal-600 text-white font-semibold"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {prop.medicineLabel}:{" "}
                    {prop.fromFacilityId.replace("FAC-", "")} &rarr;{" "}
                    {prop.toFacilityId.replace("FAC-", "")} (+
                    {prop.recommendedUnits}u)
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 5 Columns: 24-Day Depletion Trajectory & Corridor Telemetry Inspector */}
          <div className="lg:col-span-5 p-6 flex flex-col justify-between bg-white">
            <DepletionTrajectoryCard
              activeProposal={activeProposal}
              predictions={predictions}
              onApproveTransfer={onApproveTransfer}
            />
          </div>
        </div>
      </section>
    );
  }
);
