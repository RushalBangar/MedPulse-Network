/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Clinical Operator Bar, Interactive Stress-Test Filter Controls & 4-Column Executive KPI Strip.
 */

import React, { useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Download,
  FileCheck2,
  PackagePlus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Truck,
} from "lucide-react";
import { Facility, NetworkKpiSummary } from "../types/supplyChain";

interface SimulationToolbarProps {
  facilities: Facility[];
  formularyScope: "benchmark" | "full";
  demandScenario: { id: string; label: string; multiplier: number };
  leadTimeDelayDays: number;
  selectedFacilityFilter: string;
  searchQuery: string;
  kpiStats: NetworkKpiSummary;
  onChangeFormularyScope: (scope: "benchmark" | "full") => void;
  onChangeDemandScenario: (scenario: {
    id: string;
    label: string;
    multiplier: number;
  }) => void;
  onChangeLeadTimeDelay: (days: number) => void;
  onSelectFacilityFilter: (facilityId: string) => void;
  onChangeSearchQuery: (query: string) => void;
  onOpenInventoryModal: () => void;
  onApproveAllProposals: () => void;
  onOpenTestSuiteModal: () => void;
  onExportCsv: () => void;
  onResetSimulation: () => void;
}

const DEMAND_SCENARIOS = [
  {
    id: "baseline",
    short: "Baseline (1.0x)",
    label: "Baseline Clinical Operations (1.0x)",
    multiplier: 1.0,
  },
  {
    id: "surge",
    short: "ICU Surge (+35%)",
    label: "Winter ICU Demand Surge (1.35x)",
    multiplier: 1.35,
  },
  {
    id: "emergency",
    short: "Outbreak Shock (+60%)",
    label: "Regional Outbreak Emergency (1.60x)",
    multiplier: 1.6,
  },
];

export const OperatorCommandBar: React.FC<{
  actionableTransfers: number;
  onOpenInventoryModal: () => void;
  onApproveAllProposals: () => void;
  onOpenTestSuiteModal: () => void;
  onExportCsv: () => void;
  onResetSimulation: () => void;
}> = React.memo(
  ({
    actionableTransfers,
    onOpenInventoryModal,
    onApproveAllProposals,
    onOpenTestSuiteModal,
    onExportCsv,
    onResetSimulation,
  }) => {
    const [avatarFailed, setAvatarFailed] = useState<boolean>(false);

    return (
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200/90">
        <div>
          <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 mb-1">
            <span>Regional Hospital Pharmacy Coordination Network</span>
            <span aria-hidden="true">·</span>
            <span>3 Connected Healthcare Facilities</span>
            <span aria-hidden="true">·</span>
            <span>FEFO & Lead-Time Predictive Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            Preventative Medicine Supply & Redistribution Command
          </h1>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          <div className="flex items-center gap-2.5 pr-3 border-r border-slate-200">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-200 border border-slate-300 shrink-0 flex items-center justify-center">
              {!avatarFailed ? (
                <img
                  src="/src/assets/images/avatar_clinical_director_1796647947171.jpg"
                  alt="Dr. Sarah Jenkins, Chief Pharmacy Director"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs font-bold text-slate-700">SJ</span>
              )}
            </div>
            <div className="text-xs">
              <div className="font-semibold text-slate-900">
                Dr. Sarah Jenkins, PharmD
              </div>
              <div className="text-slate-500">
                Regional Supply Authorization Officer
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenInventoryModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PackagePlus
              className="w-3.5 h-3.5 text-teal-700"
              aria-hidden="true"
            />
            <span>Log Batch / Dispense</span>
          </button>

          {actionableTransfers > 0 && (
            <button
              type="button"
              onClick={onApproveAllProposals}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Auto-Resolve All ({actionableTransfers})</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenTestSuiteModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Verify Suite (16/16 Tests)</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download CSV</span>
          </button>

          <button
            type="button"
            onClick={onResetSimulation}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Baseline</span>
          </button>
        </div>
      </div>
    );
  }
);

export const SimulationFilterAndKpiStrip: React.FC<
  Omit<
    SimulationToolbarProps,
    | "onOpenInventoryModal"
    | "onApproveAllProposals"
    | "onOpenTestSuiteModal"
    | "onExportCsv"
    | "onResetSimulation"
  >
> = React.memo(
  ({
    facilities,
    formularyScope,
    demandScenario,
    leadTimeDelayDays,
    selectedFacilityFilter,
    searchQuery,
    kpiStats,
    onChangeFormularyScope,
    onChangeDemandScenario,
    onChangeLeadTimeDelay,
    onSelectFacilityFilter,
    onChangeSearchQuery,
  }) => {
    return (
      <>
        <div
          role="region"
          aria-label="Simulation and Filter Controls"
          className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4 space-y-3"
        >
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Formulary Scope Segmented Control */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  Dataset Scope:
                </span>
                <div
                  role="group"
                  aria-label="Dataset Scope"
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                >
                  <button
                    type="button"
                    aria-pressed={formularyScope === "benchmark"}
                    onClick={() => onChangeFormularyScope("benchmark")}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      formularyScope === "benchmark"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Benchmark Example (Medicine X, Y, Z)
                  </button>
                  <button
                    type="button"
                    aria-pressed={formularyScope === "full"}
                    onClick={() => onChangeFormularyScope("full")}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      formularyScope === "full"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Full Hospital Formulary (5 Medicines)
                  </button>
                </div>
              </div>

              {/* Demand Stress-Test Segmented Control */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  Consumption Rate:
                </span>
                <div
                  role="group"
                  aria-label="Consumption Rate Stress-Test"
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                >
                  {DEMAND_SCENARIOS.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      aria-pressed={demandScenario.id === sc.id}
                      onClick={() =>
                        onChangeDemandScenario({
                          id: sc.id,
                          label: sc.label,
                          multiplier: sc.multiplier,
                        })
                      }
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        demandScenario.id === sc.id
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {sc.short}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Facility Filter & Search */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Filter by Facility"
                className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              >
                <button
                  type="button"
                  aria-pressed={selectedFacilityFilter === "ALL"}
                  onClick={() => onSelectFacilityFilter("ALL")}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedFacilityFilter === "ALL"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  All Facilities
                </button>
                {facilities.map((fac) => (
                  <button
                    key={fac.id}
                    type="button"
                    aria-pressed={selectedFacilityFilter === fac.id}
                    onClick={() => onSelectFacilityFilter(fac.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedFacilityFilter === fac.id
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {fac.code}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[200px]">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <label htmlFor="medicine-search-input" className="sr-only">
                  Filter medicines by name or therapeutic class
                </label>
                <input
                  id="medicine-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onChangeSearchQuery(e.target.value)}
                  placeholder="Filter medicine..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
                />
              </div>
            </div>
          </div>

          {/* Parametric Supply-Chain Stress-Test Bar (Lead-Time Delay Simulator) */}
          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center flex-wrap gap-3">
              <div className="flex items-center gap-1.5 font-medium text-slate-600">
                <SlidersHorizontal
                  className="w-3.5 h-3.5 text-teal-700"
                  aria-hidden="true"
                />
                <label htmlFor="lead-time-delay-slider">
                  External Vendor Lead-Time Delay Shock:
                </label>
              </div>
              <input
                id="lead-time-delay-slider"
                type="range"
                min={0}
                max={8}
                step={1}
                aria-valuemin={0}
                aria-valuemax={8}
                aria-valuenow={leadTimeDelayDays}
                aria-valuetext={`${leadTimeDelayDays} days supplier delay`}
                value={leadTimeDelayDays}
                onChange={(e) => onChangeLeadTimeDelay(Number(e.target.value))}
                className="w-36 accent-teal-700 cursor-pointer"
              />
              <span className="font-mono font-semibold text-slate-900">
                +{leadTimeDelayDays} days supplier delay
              </span>
            </div>

            <div className="text-slate-500">
              Simulating vendor replenishment delays dynamically escalates{" "}
              <strong className="text-slate-700">
                Intelligent Procurement Planning
              </strong>{" "}
              reorder thresholds.
            </div>
          </div>
        </div>

        {/* 4-Column Full-Width KPI Summary Strip */}
        <div
          aria-live="polite"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Predicted Stockouts (&le; 7 Days)</span>
              <AlertTriangle
                className="w-4 h-4 text-red-600 shrink-0"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {kpiStats.criticalStockouts}
              </span>
              <span className="text-xs font-medium text-red-700">
                Critical facility-medicine pairs
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-2">
              Fastest depletion: Facility A Medicine X (4.0 days)
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Unconsumed Batch Expiry Risk</span>
              <CalendarClock
                className="w-4 h-4 text-amber-600 shrink-0"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {kpiStats.totalWastageRiskUnits}
              </span>
              <span className="text-xs font-medium text-amber-700">
                units (${kpiStats.totalWastageRiskUsd.toLocaleString()} at risk)
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-2">
              Surplus lots expiring before local consumption
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Smart Redistribution Matches</span>
              <Truck
                className="w-4 h-4 text-teal-700 shrink-0"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {kpiStats.actionableTransfers}
              </span>
              <span className="text-xs font-medium text-teal-700">
                proposals ({kpiStats.totalRedistributionUnits} units matched)
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-2">
              24–32 min courier transit vs 6–10 day vendor lead time
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Procurement Requisitions</span>
              <ShoppingCart
                className="w-4 h-4 text-slate-700 shrink-0"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {kpiStats.urgentPoCount}
              </span>
              <span className="text-xs font-medium text-slate-700">
                vendor orders recommended
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-2">
              Triggered when net stock &lt; supplier lead time
            </div>
          </div>
        </div>
      </>
    );
  }
);
